// 확보한 파일만 로컬에서 재생한다. 저장소에 원문을 넣거나 출처에서 다시 내려받지 않는다.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { afterEach, expect, it, vi } from "vitest";
import { collect } from "./run";
import { librarySource } from "./sources/library";
import { seoulCultureSource } from "./sources/seoul-culture";
import { memoryStore } from "./store-memory";

const json = process.env.RAW_SEOUL_JSON ?? "";
const xml = process.env.RAW_LIBRARY_XML ?? "";
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function replay(path: string) {
  const bytes = readFileSync(path);
  const request = vi.fn(async () => new Response(bytes));
  vi.stubGlobal("fetch", request);
  const files = new Map<string, Buffer>();
  const uploadRaw = async (key: string, data: Buffer) => {
    files.set(key, data);
  };
  return { bytes, request, files, store: { ...memoryStore().store, uploadRaw } };
}

it.runIf(json)("서울 15486 내려받기 JSON은 API 스키마에 맞지 않아도 검사 전 바이트 그대로 남는다", async () => {
  const { bytes, request, files, store } = replay(json);
  const run = await collect(seoulCultureSource(randomUUID()), store, { region: () => null });
  expect(request).toHaveBeenCalledTimes(1);
  expect(run.error).not.toBeNull();
  const bodies = [...files].filter(([path]) => path.endsWith(".gz"));
  expect(bodies.length).toBe(1);
  expect(gunzipSync(bodies[0][1]).equals(bytes)).toBe(true);
});

const region = (sido: string, gu: string) =>
  sido === "서울" && gu === "송파구" ? { sidoCode: "11", sigunguCode: "11710" } : null;

it.runIf(xml)("같은 정보나루 XML 두 번을 따로 보관하고 실제 호출·용량·시간을 기록한다", async () => {
  const { bytes, request, files, store } = replay(xml);
  const key = randomUUID();
  const run = await collect(librarySource(key, { perRun: 0, listPagesPerRun: 2 }), store, { region });
  expect(run.error).toBeNull();
  expect(request).toHaveBeenCalledTimes(2);
  const bodies = [...files].filter(([path]) => path.endsWith(".gz"));
  expect(bodies.length).toBe(2);
  for (const [, data] of bodies) expect(gunzipSync(data).equals(bytes)).toBe(true);
  const summary = [...files].find(([path]) => path.endsWith("/summary.json"))?.[1].toString() ?? "";
  expect([...files.keys(), summary].some((s) => s.includes(key))).toBe(false);
  const stats = JSON.parse(summary);
  expect(stats).toMatchObject({ calls: 2, receivedBytes: bytes.length * 2, storedBytes: bodies[0][1].length * 2 });
  expect(stats.elapsedMs).toBeGreaterThan(0);
  expect(Date.parse(stats.expiresAt) - Date.parse(stats.startedAt)).toBe(30 * 86400_000);
});

it.runIf(xml)("정보나루 XML 저장이 실패해도 목록 처리를 끝내고 다시 요청하지 않는다", async () => {
  const { request, store } = replay(xml);
  const uploadRaw = vi.fn(async () => {
    throw new Error();
  });
  const source = librarySource(randomUUID(), { perRun: 0, listPagesPerRun: 1 });
  const run = await collect(source, { ...store, uploadRaw }, { region });
  expect(request).toHaveBeenCalledTimes(1);
  expect(run.error).toBeNull();
  expect(uploadRaw).toHaveBeenCalled();
});

it.runIf(xml)("업로드가 응답하지 않아도 수집을 마치고 실패 용량은 집계에서 뺀다", async () => {
  const { store, files } = replay(xml);
  vi.useFakeTimers();
  const uploading = Promise.withResolvers<void>();
  const uploadRaw = async (path: string, data: Buffer) => {
    if (!path.endsWith(".gz")) return store.uploadRaw(path, data);
    uploading.resolve();
    return new Promise<void>(() => {});
  };
  const source = librarySource(randomUUID(), { perRun: 0, listPagesPerRun: 1 });
  const result = collect(source, { ...store, uploadRaw }, { region });
  await uploading.promise;
  await vi.advanceTimersByTimeAsync(10_000);
  expect(files.size).toBe(1);
  expect(JSON.parse([...files.values()][0].toString())).toMatchObject({ failed: 1, storedBytes: 0 });
  expect((await result).error).toBeNull();
});

it.runIf(xml)("인증키가 본문에 있으면 그 응답은 보관하지 않는다", async () => {
  const { bytes, files, store } = replay(xml);
  // 원문을 고치지 않고 원문에 이미 있는 문자열을 요청 키 자리에 쓴다.
  const marker = bytes.toString().match(/<libCode>(\d+)<\/libCode>/)?.[1];
  if (!marker) throw new Error("도서관 코드 없음");
  const run = await collect(librarySource(marker, { perRun: 0, listPagesPerRun: 1 }), store, { region });
  expect(run.error).toBeNull();
  expect([...files.keys()].some((path) => path.endsWith(".gz"))).toBe(false);
  expect([...files.keys()].some((path) => path.endsWith("/summary.json"))).toBe(true);
});
