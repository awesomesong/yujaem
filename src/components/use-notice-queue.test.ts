import { describe, expect, it } from "vitest";
import { type NoticeQueue, nextNotice, replaceNotices } from "./use-notice-queue";

// 알림 하나를 띄울 때나 여러 개를 차례로 띄울 때나 key가 바뀌어 Toast가 새로 그려진다
describe("알림 차례", () => {
  const empty: NoticeQueue<string> = { key: 0, list: [] };

  it("하나를 띄우든 여럿을 띄우든 key가 는다", () => {
    const one = replaceNotices(empty, ["저장"]);
    expect(one).toEqual({ key: 1, list: ["저장"] });
    const many = replaceNotices(one, ["로그인", "저장"]);
    expect(many).toEqual({ key: 2, list: ["로그인", "저장"] });
  });

  it("같은 알림으로 바꿔도 key가 바뀐다(이전 타이머에 끌려가지 않게)", () => {
    const a = replaceNotices(empty, ["저장"]);
    expect(replaceNotices(a, ["저장"]).key).not.toBe(a.key);
  });

  it("앞 알림이 닫히면 다음 것이 열리고, 다 닫히면 빈다", () => {
    const q = replaceNotices(empty, ["로그인", "저장"]);
    const second = nextNotice(q);
    expect(second).toEqual({ key: 2, list: ["저장"] });
    expect(nextNotice(second)).toEqual({ key: 3, list: [] });
  });

  it("빈 목록으로 바꾸면 닫힌다", () => {
    expect(replaceNotices(replaceNotices(empty, ["저장"]), []).list).toEqual([]);
  });
});
