import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { effectiveDate, parseInline, parseLegalDoc } from "./legal-doc";

describe("parseInline", () => {
  it("굵게, 사이트 경로 코드, 주소, 이메일을 나눈다", () => {
    expect(parseInline("**목차** 보기 `/privacy`, https://a.com/x. 문의 kshs@gmail.com으로")).toEqual([
      { kind: "bold", text: "목차" },
      { kind: "text", text: " 보기 " },
      { kind: "link", text: "/privacy", href: "/privacy" },
      { kind: "text", text: ", " },
      { kind: "link", text: "https://a.com/x", href: "https://a.com/x" },
      { kind: "text", text: ". 문의 " },
      { kind: "link", text: "kshs@gmail.com", href: "mailto:kshs@gmail.com" },
      { kind: "text", text: "으로" },
    ]);
  });

  it("사이트 경로가 아닌 코드는 글자로 둔다", () => {
    expect(parseInline("`region` 쿠키")).toEqual([
      { kind: "text", text: "region" },
      { kind: "text", text: " 쿠키" },
    ]);
  });
});

describe("parseLegalDoc", () => {
  const src = [
    "# 유잼 개인정보 처리방침",
    "",
    "서문입니다.",
    "",
    "**목차**",
    "1. 짧은 이름",
    "2. 둘째",
    "",
    "## 1. 긴 첫째 절",
    "첫 문단이",
    "이어집니다.",
    "",
    "| 가 | 나 |",
    "|---|---|",
    "| **굵게** | 값 |",
    "",
    "### 1-1. 아래 제목",
    "- 하나",
    "  - 하나의 아래",
    "- 둘",
    "",
    "## 2. 둘째 절",
    "1. 번호 목록",
    "   - 들여쓴 줄",
    "",
    "이 처리방침은 2026년 12월 5일부터 적용됩니다.",
  ].join("\n");
  const doc = parseLegalDoc(src, "privacy");

  it("제목과 시행일", () => {
    expect(doc.title).toBe("유잼 개인정보 처리방침");
    expect(doc.effective).toEqual({ iso: "2026-12-05", label: "2026년 12월 5일" });
  });

  it("'**목차**' 목록은 본문에서 빼고 목차 이름으로 쓴다", () => {
    expect(doc.toc).toEqual([
      { id: "privacy-1", label: "짧은 이름" },
      { id: "privacy-2", label: "둘째" },
    ]);
    expect(doc.blocks.some((b) => b.kind === "paragraph" && b.text[0]?.text === "목차")).toBe(false);
  });

  it("문단 줄을 잇고, 표·목록·아래 제목을 읽는다", () => {
    expect(doc.blocks[1]).toEqual({ kind: "section", id: "privacy-1", title: "1. 긴 첫째 절" });
    expect(doc.blocks[2]).toEqual({ kind: "paragraph", text: [{ kind: "text", text: "첫 문단이 이어집니다." }] });
    expect(doc.blocks[3]).toEqual({
      kind: "table",
      head: [[{ kind: "text", text: "가" }], [{ kind: "text", text: "나" }]],
      rows: [[[{ kind: "bold", text: "굵게" }], [{ kind: "text", text: "값" }]]],
    });
    expect(doc.blocks[4]).toMatchObject({ kind: "heading", level: 3 });
    expect(doc.blocks[5]).toMatchObject({
      kind: "list",
      ordered: false,
      items: [{ children: [{ text: [{ text: "하나의 아래" }] }] }, { text: [{ text: "둘" }] }],
    });
    expect(doc.blocks[7]).toMatchObject({ kind: "list", ordered: true, items: [{ children: [{}] }] });
  });

  it("빈 줄 뒤 들여 쓴 문단은 같은 항목에 붙고, 다음 번호가 이어진다", () => {
    const d = parseLegalDoc("## 제1조\n1. 첫째\n   - 아래\n\n   설명 문단\n2. 둘째\n3. 셋째", "terms");
    expect(d.blocks).toHaveLength(2);
    expect(d.blocks[1]).toMatchObject({
      kind: "list",
      ordered: true,
      start: 1,
      items: [{ children: [{}], after: [[{ text: "설명 문단" }]] }, { text: [{ text: "둘째" }] }, {}],
    });
  });

  it("번호 목록이 끊겨 다시 시작하면 그 번호부터", () => {
    expect(parseLegalDoc("## 가\n본문\n\n4. 넷째", "terms").blocks[2]).toMatchObject({ kind: "list", start: 4 });
  });

  it("실제 약관 제11조는 한 목록 안에 제1~4항이 있다", () => {
    const terms = parseLegalDoc(readFileSync("docs/legal/terms.md", "utf8"), "terms");
    const i = terms.blocks.findIndex((b) => b.kind === "section" && b.title.startsWith("제11조"));
    const list = terms.blocks[i + 1];
    expect(list).toMatchObject({ kind: "list", ordered: true, start: 1 });
    expect(list.kind === "list" && list.items).toHaveLength(4);
    expect(terms.blocks[i + 2]).toMatchObject({ kind: "section" });
  });

  it("두 문서의 절 이름표가 겹치지 않는다(숨겨 둔 앞 문서와 섞이지 않게)", () => {
    const terms = parseLegalDoc(readFileSync("docs/legal/terms.md", "utf8"), "terms");
    const privacy = parseLegalDoc(readFileSync("docs/legal/privacy.md", "utf8"), "privacy");
    const ids = [...terms.toc, ...privacy.toc].map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("목차가 없으면 절 제목을 목차로 쓴다", () => {
    expect(parseLegalDoc("# 약관\n\n## 제1조 (목적)\n본문", "terms").toc).toEqual([
      { id: "terms-1", label: "제1조 (목적)" },
    ]);
  });

  it("실제 두 문서를 읽고 시행일이 같다", () => {
    const terms = parseLegalDoc(readFileSync("docs/legal/terms.md", "utf8"), "terms");
    const privacy = parseLegalDoc(readFileSync("docs/legal/privacy.md", "utf8"), "privacy");
    expect(terms.title).toBe("유잼 이용약관");
    expect(privacy.title).toBe("유잼 개인정보 처리방침");
    expect(privacy.toc).toHaveLength(13);
    expect(terms.effective).not.toBeNull();
    expect(terms.effective).toEqual(privacy.effective);
  });
});

describe("effectiveDate", () => {
  it("날짜가 없으면 null", () => {
    expect(effectiveDate("시행일 없음")).toBeNull();
  });
});
