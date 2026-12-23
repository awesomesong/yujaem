// 운영 알림. 실제는 슬랙 Incoming Webhook, 테스트는 가짜 함수
// https://docs.slack.dev/messaging/sending-messages-using-incoming-webhooks/
// https://docs.slack.dev/messaging/formatting-message-text/

/** 알림 한 건을 보낸다. 실패하면 throw */
export type Alert = (text: string) => Promise<void>;

/** 슬랙은 & < >만 제어 글자로 읽는다. 출처 글의 '<!channel>' 같은 글이 그대로 동작하지 않게 이 셋만 바꾼다 */
const escapeSlack = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function slackAlert(webhookUrl: string, fetcher: typeof fetch = fetch): Alert {
  return async (text) => {
    const res = await fetcher(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: escapeSlack(text) }),
      signal: AbortSignal.timeout(10_000),
      // 웹훅 주소가 다른 곳으로 넘기면 따라가지 않는다(openforis/collect-earth alertWebhook.ts와 같음)
      redirect: "error",
    });
    if (!res.ok) throw new Error(`슬랙 알림 실패 ${res.status}: ${await res.text()}`);
  };
}

// decodeEntities가 다 풀고도 남은 HTML 문자(&lt; &#39; &zwnj; 등)
const LEFTOVER_ENTITY = /&(#x[\da-f]+|#\d+|[a-z]+);/i;

/** 사용자에게 보이는 글 칸에 풀리지 않은 HTML 문자가 남았는지 */
export const hasBrokenText = (...texts: (string | null | undefined)[]) =>
  texts.some((t) => t != null && LEFTOVER_ENTITY.test(t));

export const MAX_EXAMPLES = 10;

/** 요금 글이 애매해 새로 거른 행사들 → 알림 글 */
export function unclearFeeMessage(sourceId: string, lines: string[]) {
  const more = lines.length > MAX_EXAMPLES ? [`… 외 ${lines.length - MAX_EXAMPLES}건`] : [];
  return [
    `[유잼 수집] 요금이 애매해서 뺀 행사 ${lines.length}건 (${sourceId})`,
    ...lines.slice(0, MAX_EXAMPLES).map((l) => `• ${l}`),
    ...more,
  ].join("\n");
}

/** 책 수집이 실패한 날 → 알림 글. 저장 전에 멈추므로 지난 책이 그대로 보인다 */
export const bookFailureMessage = (sourceId: string, error: string) =>
  `[유잼 수집] 책을 새로 받지 못해 지난 책을 그대로 보여 줍니다 (${sourceId})\n• ${error}`;

/** 수집 한 번에 깨진 글자가 남은 항목들 → 알림 글 */
export function brokenTextMessage(sourceId: string, titles: string[]) {
  const lines = titles.slice(0, MAX_EXAMPLES).map((t) => `• ${t}`);
  const more = titles.length > MAX_EXAMPLES ? [`… 외 ${titles.length - MAX_EXAMPLES}건`] : [];
  return [`[유잼 수집] 깨진 글자 ${titles.length}건 (${sourceId})`, ...lines, ...more].join("\n");
}
