import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, it, vi } from "vitest";
import { fetchSource, withRawData } from "./raw-data";

const xml = process.env.RAW_LIBRARY_XML ?? "";

it.runIf(xml)("원본 저장 통계에서 요청 실패와 실제 XML 업로드 실패를 구분한다", async () => {
  const bytes = readFileSync(xml);
  const url = `http://data4library.kr/api/libSrch?authKey=${randomUUID()}`;
  const request = vi.fn(async () => new Response(bytes));
  request.mockRejectedValueOnce(new DOMException("", "TimeoutError"));
  vi.stubGlobal("fetch", request);
  let summary = "";
  try {
    await withRawData(
      "library",
      async (path, data) => {
        if (path.endsWith(".gz")) throw new Error(url);
        summary = data.toString();
      },
      async () => {
        await expect(fetchSource(url, {})).rejects.toMatchObject({ name: "TimeoutError" });
        const response = await fetchSource(url, {});
        expect(Buffer.from(await response.arrayBuffer()).equals(bytes)).toBe(true);
      },
    );
    expect(request).toHaveBeenCalledTimes(2);
    expect(summary.includes("authKey")).toBe(false);
    const stats = JSON.parse(summary);
    expect(stats).toMatchObject({
      calls: 2,
      requestFailed: 1,
      requestTimeouts: 1,
      receivedBytes: bytes.length,
      stored: 0,
      storedBytes: 0,
      failed: 1,
      failures: { upload: 1 },
      uploadTimeouts: 0,
    });
    expect(stats.processingMs).toBeGreaterThanOrEqual(0);
  } finally {
    vi.unstubAllGlobals();
  }
});
