// 처리방침 약속: 검색어를 보낸 요청과 응답을 OpenAI가 앱 상태로 30일 보관하지 않게 store: false로 보낸다
// https://developers.openai.com/api/docs/guides/your-data ('/v1/responses': store를 빼면 30일 보관)
import { expect, it } from "vitest";
import { openAiSearch } from "./openai";

it("Responses API 요청 본문에 store: false가 들어간다", async () => {
  let body: Record<string, unknown> | null = null;
  const fetchImpl = (async (_url: unknown, init?: RequestInit) => {
    body = JSON.parse(String(init?.body));
    return new Response(JSON.stringify({ error: { message: "x" } }), {
      status: 500,
      headers: { "content-type": "application/json" },
    });
  }) as unknown as typeof fetch;
  await openAiSearch("test-key", fetchImpl)("이번 주말 마포 전시", {
    sido: [{ code: "11", name: "서울" }],
    sigungu: [{ code: "11440", name: "서울 마포구" }],
  });
  expect(body).toMatchObject({ store: false });
});
