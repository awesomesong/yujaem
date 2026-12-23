import { describe, expect, it } from "vitest";
import { openAiSearch } from "./openai";
import type { AiRegions } from "./types";

const REGIONS: AiRegions = { sido: [{ code: "11", name: "서울" }], sigungu: [{ code: "11440", name: "서울 마포구" }] };
const ANSWER = {
  conditions: {
    category: "exhibition",
    sido_code: "11",
    sigungu_code: "11440",
    date: { kind: "this_weekend", year: null, month: null, day: null },
    keywords: [],
  },
  suggestions: [],
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const responseBody = (status: string, text: string | null) => ({
  id: "resp_1",
  object: "response",
  created_at: 0,
  status,
  model: "gpt-6-luna",
  output:
    text === null
      ? []
      : [
          {
            id: "msg_1",
            type: "message",
            role: "assistant",
            status: "completed",
            content: [{ type: "output_text", text, annotations: [] }],
          },
        ],
  incomplete_details: status === "incomplete" ? { reason: "max_output_tokens" } : null,
});
const withFetch = (res: () => Response) => openAiSearch("test-key", (async () => res()) as unknown as typeof fetch);

describe("OpenAI 문장 검색(가짜 네트워크)", () => {
  it("구조화 출력을 조건으로 돌려준다", async () => {
    const r = await withFetch(() => json(200, responseBody("completed", JSON.stringify(ANSWER))))(
      "이번 주말 마포 전시",
      REGIONS,
    );
    expect(r).toEqual({ ok: true, value: ANSWER });
  });
  it("덜 온 응답은 incomplete", async () => {
    const r = await withFetch(() => json(200, responseBody("incomplete", null)))("q", REGIONS);
    expect(r).toEqual({ ok: false, reason: "incomplete" });
  });
  it("지출 한도 429는 spend_limit", async () => {
    const r = await withFetch(() =>
      json(429, { error: { message: "limit", type: "insufficient_quota", code: "project_spend_limit_exceeded" } }),
    )("q", REGIONS);
    expect(r).toEqual({ ok: false, reason: "spend_limit" });
  });
  it("요청이 몰려 생긴 429는 그냥 error(한도 알림을 보내지 않음)", async () => {
    const r = await withFetch(() =>
      json(429, { error: { message: "slow down", type: "requests", code: "rate_limit_exceeded" } }),
    )("q", REGIONS);
    expect(r).toEqual({ ok: false, reason: "error" });
  });
  it("5xx도 error", async () => {
    const r = await withFetch(() => json(500, { error: { message: "boom" } }))("q", REGIONS);
    expect(r).toEqual({ ok: false, reason: "error" });
  });
});
