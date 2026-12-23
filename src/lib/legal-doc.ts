// docs/legal/의 이용약관·개인정보 처리방침 마크다운을 화면에 그릴 블록으로 바꾼다(design/account-screens.md LegalPage).
// 두 문서가 쓰는 문법만 읽는다: 제목(# ## ###), 문단, 목록(- 와 1. , 한 단계 들여쓰기), 표, 굵게, `코드`, 주소·이메일

export type Inline =
  | { kind: "text"; text: string }
  | { kind: "bold"; text: string }
  | { kind: "link"; text: string; href: string };

/** after: 빈 줄 다음에 들여 써서 이어 쓴 문단(약관 제11조 제1항 아래 설명 등) */
export type ListItem = { text: Inline[]; children: ListItem[]; after: Inline[][] };

export type Block =
  | { kind: "heading"; level: 3; text: Inline[] }
  | { kind: "section"; id: string; title: string }
  | { kind: "paragraph"; text: Inline[] }
  | { kind: "list"; ordered: boolean; start: number; items: ListItem[] }
  | { kind: "table"; head: Inline[][]; rows: Inline[][][] };

export type LegalDoc = {
  title: string;
  /** 문서 끝 '…부터 적용됩니다'의 날짜. 없으면 null */
  effective: { iso: string; label: string } | null;
  /** 목차: 문서에 '**목차**' 목록이 있으면 그 이름, 없으면 절 제목 */
  toc: { id: string; label: string }[];
  blocks: Block[];
};

const SITE_PATHS = new Set(["/terms", "/privacy"]);
// 주소·이메일 끝에 붙은 문장부호는 링크에서 뺀다
const TOKEN = /\*\*(.+?)\*\*|`([^`]+)`|(https?:\/\/[^\s)]+[^\s).,])|([\w.+-]+@[\w-]+\.[\w.]+[A-Za-z])/g;

export function parseInline(src: string): Inline[] {
  const out: Inline[] = [];
  let last = 0;
  for (const m of src.matchAll(TOKEN)) {
    if (m.index > last) out.push({ kind: "text", text: src.slice(last, m.index) });
    const [, bold, code, url, email] = m;
    if (bold !== undefined) out.push({ kind: "bold", text: bold });
    else if (code !== undefined)
      out.push(SITE_PATHS.has(code) ? { kind: "link", text: code, href: code } : { kind: "text", text: code });
    else if (url !== undefined) out.push({ kind: "link", text: url, href: url });
    else if (email !== undefined) out.push({ kind: "link", text: email, href: `mailto:${email}` });
    last = m.index + m[0].length;
  }
  if (last < src.length) out.push({ kind: "text", text: src.slice(last) });
  return out;
}

const LIST_LINE = /^(\s*)(-|\d+\.)\s+(.*)$/;
const cells = (line: string) =>
  line
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((c) => parseInline(c.trim()));

function parseList(lines: string[]): { ordered: boolean; start: number; items: ListItem[] } {
  const items: ListItem[] = [];
  let ordered = false;
  let start = 1;
  let afterBlank = false;
  for (const line of lines) {
    if (!line.trim()) {
      afterBlank = true;
      continue;
    }
    const m = LIST_LINE.exec(line);
    if (!m) {
      const prev = items.at(-1);
      if (prev && afterBlank) prev.after.push(parseInline(line.trim()));
      else {
        // 빈 줄 없이 이어 쓴 줄은 앞 항목 글에 붙인다
        const target = prev?.children.at(-1) ?? prev;
        target?.text.push({ kind: "text", text: ` ${line.trim()}` });
      }
      afterBlank = false;
      continue;
    }
    afterBlank = false;
    const [, indent, marker, text] = m;
    const item: ListItem = { text: parseInline(text), children: [], after: [] };
    if (indent.length >= 2 && items.length) items[items.length - 1].children.push(item);
    else {
      if (items.length === 0) {
        ordered = marker !== "-";
        if (ordered) start = Number.parseInt(marker, 10);
      }
      items.push(item);
    }
  }
  return { ordered, start, items };
}

const plain = (text: Inline[]) => text.map((t) => t.text).join("");

/**
 * idPrefix는 절 이름표(목차 링크) 앞머리. 문서마다 달라야 한다: cacheComponents는 떠난 화면을 숨겨 두므로
 * 두 문서가 같은 이름표를 쓰면 목차가 숨겨진 문서의 절로 갈 수 있다(node_modules/next/dist/docs/app/guides/preserving-ui-state.md)
 */
export function parseLegalDoc(src: string, idPrefix: string): LegalDoc {
  const lines = src.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  let title = "";
  let i = 0;
  let sections = 0;
  let tocLabels: string[] | null = null;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }
    if (line.startsWith("# ")) {
      title = line.slice(2).trim();
      i++;
    } else if (line.startsWith("## ")) {
      sections++;
      blocks.push({ kind: "section", id: `${idPrefix}-${sections}`, title: line.slice(3).trim() });
      i++;
    } else if (line.startsWith("### ")) {
      blocks.push({ kind: "heading", level: 3, text: parseInline(line.slice(4).trim()) });
      i++;
    } else if (line.trimStart().startsWith("|")) {
      const rows: string[] = [];
      while (i < lines.length && lines[i].trimStart().startsWith("|")) rows.push(lines[i++]);
      const [head, , ...body] = rows; // 둘째 줄은 |---| 구분선
      blocks.push({ kind: "table", head: cells(head), rows: body.map(cells) });
    } else if (LIST_LINE.test(line)) {
      const group: string[] = [];
      // 빈 줄 하나 다음에 들여 쓴 줄이 오면 같은 목록의 이어 쓴 문단으로 본다
      const continues = (n: number) =>
        lines[n]?.trim()
          ? LIST_LINE.test(lines[n]) || /^\s{2,}/.test(lines[n])
          : /^\s{2,}\S/.test(lines[n + 1] ?? "") && !LIST_LINE.test(lines[n + 1] ?? "");
      while (i < lines.length && continues(i)) group.push(lines[i++]);
      const list = parseList(group);
      const prev = blocks.at(-1);
      // '**목차**' 문단 바로 아래 목록은 화면이 따로 그리는 목차로 쓴다
      if (prev?.kind === "paragraph" && plain(prev.text) === "목차" && prev.text[0]?.kind === "bold") {
        blocks.pop();
        tocLabels = list.items.map((it) => plain(it.text));
      } else blocks.push({ kind: "list", ...list });
    } else {
      const para: string[] = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        !/^(#{1,3} |\s*\|)/.test(lines[i]) &&
        !(para.length && LIST_LINE.test(lines[i]))
      )
        para.push(lines[i++].trim());
      blocks.push({ kind: "paragraph", text: parseInline(para.join(" ")) });
    }
  }

  const sectionBlocks = blocks.filter((b) => b.kind === "section");
  const toc = sectionBlocks.map((s, n) => ({ id: s.id, label: tocLabels?.[n] ?? s.title }));
  return { title, effective: effectiveDate(src), toc, blocks };
}

/** '2026년 12월 25일부터 적용됩니다' → { iso: "2026-12-25", label: "2026년 12월 25일" } */
export function effectiveDate(src: string): LegalDoc["effective"] {
  const m = /(\d{4})년 (\d{1,2})월 (\d{1,2})일부터 적용/.exec(src);
  if (!m) return null;
  const [, y, mo, d] = m;
  return { iso: `${y}-${mo.padStart(2, "0")}-${d.padStart(2, "0")}`, label: `${y}년 ${Number(mo)}월 ${Number(d)}일` };
}
