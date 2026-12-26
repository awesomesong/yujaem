import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, it, vi } from "vitest";
import { fetchSource, withRawData } from "./raw-data";

const xml = process.env.RAW_LIBRARY_XML ?? "";

it.runIf(xml)("보관용 읽기가 끝나지 않아도 수집 결과를 돌려주고 원래 응답은 취소하지 않는다", async () => {
  const bytes = readFileSync(xml);
  const stream = new TransformStream<Uint8Array, Uint8Array>();
  const writer = stream.writable.getWriter();
  const request = vi.fn(async () => new Response(stream.readable));
  const files = new Map<string, Buffer>();
  vi.useFakeTimers();
  vi.stubGlobal("fetch", request);
  try {
    const result = withRawData(
      "library",
      async (path, data) => {
        files.set(path, data);
      },
      () => fetchSource(`http://data4library.kr/api/libSrch?authKey=${randomUUID()}`, { cache: "no-store" }),
    );
    // 실제 XML을 그대로 보내고 응답 종료만 늦춘다.
    await writer.write(bytes);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(files.size).toBe(1);
    expect(JSON.parse([...files.values()][0].toString())).toMatchObject({ failed: 1, stored: 0 });
    expect(request).toHaveBeenCalledTimes(1);
    const response = await result;
    await writer.close();
    expect(Buffer.from(await response.arrayBuffer()).equals(bytes)).toBe(true);
  } finally {
    if (!writer.desiredSize) await writer.abort();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  }
});
