// 문장 검색 AI 실제 구현: OpenAI Responses API 구조화 출력(https://github.com/openai/openai-node/blob/master/docs/structured-outputs.md)
// 5초까지 기다리고 재시도하지 않는다. 지출 한도(429 project_spend_limit_exceeded 등)는 따로 나눠 알린다
// (https://developers.openai.com/api/docs/guides/spend-limits). 키는 서버에서만 읽는다
// store: false: 요청·응답을 OpenAI 앱 상태로 30일 보관하지 않는다(처리방침 7절, https://developers.openai.com/api/docs/guides/your-data)
import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { interpretationSchema, MODEL, systemPrompt } from "./schema";
import type { AiFailure, AiInterpretation, SearchAi } from "./types";

const TIMEOUT_MS = 5000;
const SPEND_LIMIT_CODES = new Set([
  "project_spend_limit_exceeded",
  "organization_spend_limit_exceeded",
  "api_key_spend_limit_exceeded",
  "insufficient_quota",
]);

function classifyError(e: unknown): AiFailure {
  if (e instanceof OpenAI.APIConnectionTimeoutError) return "timeout";
  const err = e as { status?: number; code?: string | null; error?: { code?: string | null } };
  const code = err.code ?? err.error?.code ?? null;
  if (err.status === 429 && code && SPEND_LIMIT_CODES.has(code)) return "spend_limit";
  if (code === "insufficient_quota") return "spend_limit";
  return "error";
}

export function openAiSearch(apiKey: string, fetchImpl?: typeof fetch): SearchAi {
  const client = new OpenAI({ apiKey, timeout: TIMEOUT_MS, maxRetries: 0, ...(fetchImpl ? { fetch: fetchImpl } : {}) });
  return async (q, regions) => {
    try {
      const res = await client.responses.parse({
        model: MODEL,
        store: false,
        reasoning: { effort: "low" },
        input: [
          { role: "system", content: systemPrompt(regions) },
          { role: "user", content: q },
        ],
        text: { format: zodTextFormat(interpretationSchema(regions), "search") },
      });
      if (res.status === "incomplete") return { ok: false, reason: "incomplete" };
      const refused = res.output.some((o) => o.type === "message" && o.content.some((c) => c.type === "refusal"));
      if (refused) return { ok: false, reason: "refusal" };
      if (!res.output_parsed) return { ok: false, reason: "incomplete" };
      return { ok: true, value: res.output_parsed as AiInterpretation };
    } catch (e) {
      return { ok: false, reason: classifyError(e) };
    }
  };
}
