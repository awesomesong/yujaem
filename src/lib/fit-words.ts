/**
 * 단어 단위 말줄임. fits가 참인 가장 긴 "앞 단어들 + …"을 고른다.
 * 첫 단어조차 안 들어가면 원문을 그대로 돌려준다(CSS 줄 수 제한이 글자로 자른다)
 */
export function fitWords(text: string, fits: (candidate: string) => boolean) {
  if (fits(text)) return text;
  const words = text.split(/\s+/);
  for (let n = words.length - 1; n > 0; n--) {
    const candidate = `${words
      .slice(0, n)
      .join(" ")
      .replace(/[\s\-–—·,:;(/[]+$/, "")}…`;
    if (fits(candidate)) return candidate;
  }
  return text;
}
