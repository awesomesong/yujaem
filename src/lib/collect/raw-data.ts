import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";
import { promisify } from "node:util";
import { gzip } from "node:zlib";
import { todayInSeoul } from "../format";

const compress = promisify(gzip);
const retentionMs = 30 * 24 * 60 * 60 * 1000;
export type UploadRaw = (path: string, data: Buffer) => Promise<void>;

// 출처마다 병렬 상세 조회와 재시도가 있다. 같은 서버에서 겹쳐 실행한 Cron끼리도 기록을 섞지 않는다.
type SourceFetch = (url: string, init: RequestInit) => Promise<Response>;
const current = new AsyncLocalStorage<SourceFetch>();
export const fetchSource: SourceFetch = (url, init) => (current.getStore() ?? fetch)(url, init);

function storageStatus(error: unknown) {
  if (error instanceof Error && error.name === "TimeoutError") return "timeout";
  if (error && typeof error === "object" && "status" in error) {
    const status = error.status;
    if (typeof status === "number" && Number.isInteger(status) && status >= 400 && status < 600) return String(status);
  }
  return "unknown";
}

export async function withRawData<T>(sourceId: string, upload: UploadRaw | undefined, collect: () => Promise<T>) {
  if (!upload) return collect();
  const start = new Date();
  const prefix = `${sourceId}/${todayInSeoul(start)}/${randomUUID()}`;
  const stats = {
    sourceId,
    startedAt: start.toISOString(),
    expiresAt: new Date(start.getTime() + retentionMs).toISOString(),
    calls: 0,
    requestFailed: 0,
    requestTimeouts: 0,
    httpErrors: 0,
    receivedBytes: 0,
    storedBytes: 0,
    stored: 0,
    failed: 0,
    failures: { read: 0, gzip: 0, upload: 0 },
    uploadTimeouts: 0,
    uploadErrors: {} as Record<string, number>,
    processingMs: 0,
    elapsedMs: 0,
  };
  const pending = new Set<Promise<void>>();
  const save = async (response: Response, sequence: number) => {
    const began = performance.now();
    let stage: keyof typeof stats.failures = "read";
    // 원래 Response는 기존 파서가 쓴다. 복제본을 읽는 데 실패해도 API를 다시 부르지 않는다.
    try {
      const bytes = Buffer.from(await response.clone().arrayBuffer());
      stats.receivedBytes += bytes.length;
      stage = "gzip";
      const data = await compress(bytes);
      stage = "upload";
      await upload(`${prefix}/${sequence}-${response.status}.gz`, data);
      stats.storedBytes += data.length;
      stats.stored++;
    } catch (error) {
      stats.failed++;
      stats.failures[stage]++;
      if (stage === "upload") {
        const status = storageStatus(error);
        if (status === "timeout") stats.uploadTimeouts++;
        else stats.uploadErrors[status] = (stats.uploadErrors[status] ?? 0) + 1;
      }
    } finally {
      // 응답별 보관 처리 시간 합계. 병렬 실행 시 전체 경과 시간보다 클 수 있다.
      stats.processingMs += performance.now() - began;
    }
  };
  const capture: SourceFetch = async (url, init) => {
    const sequence = ++stats.calls;
    let response: Response;
    try {
      response = await fetch(url, init);
    } catch (error) {
      stats.requestFailed++;
      if (error instanceof Error && error.name === "TimeoutError") stats.requestTimeouts++;
      throw error;
    }
    // HTTP 오류도 본문이 있으면 저장 대상이다. 응답 자체가 없었던 호출과 구분한다.
    if (!response.ok) stats.httpErrors++;
    // 업로드 대기 시간이 다음 호출 간격이나 도서관 수집 시간 한도를 잠식하지 않게 한다.
    const job = save(response, sequence).finally(() => pending.delete(job));
    pending.add(job);
    return response;
  };
  try {
    return await current.run(capture, collect);
  } finally {
    if (stats.calls > 0) {
      await Promise.all(pending);
      stats.elapsedMs = Date.now() - start.getTime();
      try {
        await upload(`${prefix}/summary.json`, Buffer.from(JSON.stringify(stats)));
      } catch (error) {
        console.warn("원본 수집 집계 저장 실패", storageStatus(error), stats);
      }
    }
  }
}
