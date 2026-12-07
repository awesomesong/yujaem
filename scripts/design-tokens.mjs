// venture/design/DESIGN.md 앞머리 YAML → src/app/theme.css (Tailwind v4 @theme)
// 생성 파일은 손으로 고치지 않는다. 바꿀 때는 DESIGN.md를 고치고 `pnpm design:tokens`.
//
// 공식 `design.md export --format css-tailwind`(v0.4.0)은 typography의 lineHeight와
// components를 내보내지 않아서, 같은 YAML을 읽어 이 두 가지까지 만든다.
// - typography → Tailwind 글자 크기 토큰(--text-NAME + --line-height·--font-weight·--letter-spacing)
//   https://tailwindcss.com/docs/font-size#customizing-your-theme
// - components의 크기(height·width·size·padding) → --c-NAME-PROP 변수. 쓰는 법: h-(--c-search-field-height)
// - Tailwind 기본 색·글자 크기·둥글기는 지워(initial) 토큰 밖 값을 쓸 수 없게 한다
//   https://tailwindcss.com/docs/theme#overriding-the-default-theme
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const source = "venture/design/DESIGN.md";
const target = "src/app/theme.css";

const md = readFileSync(resolve(root, source), "utf8");
const front = md.match(/^---\n([\s\S]*?)\n---/);
if (!front) throw new Error(`${source}: 앞머리 YAML이 없음`);
const tokens = parse(front[1]);

const lines = [];
const out = (s) => lines.push(`  ${s}`);

out("--color-*: initial;");
for (const [name, value] of Object.entries(tokens.colors)) out(`--color-${name}: ${value};`);

out("--text-*: initial;");
out("--font-weight-*: initial;");
out("--tracking-*: initial;");
for (const [name, t] of Object.entries(tokens.typography)) {
  out(`--text-${name}: ${t.fontSize};`);
  if (t.lineHeight !== undefined) out(`--text-${name}--line-height: ${t.lineHeight};`);
  if (t.fontWeight !== undefined) out(`--text-${name}--font-weight: ${t.fontWeight};`);
  if (t.letterSpacing !== undefined) out(`--text-${name}--letter-spacing: ${t.letterSpacing};`);
}

out("--radius-*: initial;");
for (const [name, value] of Object.entries(tokens.rounded)) out(`--radius-${name}: ${value};`);

for (const [name, value] of Object.entries(tokens.spacing)) out(`--spacing-${name}: ${value};`);

const sizeProps = ["height", "width", "size", "padding"];
const vars = [];
for (const [name, c] of Object.entries(tokens.components)) {
  for (const prop of sizeProps) {
    if (c[prop] !== undefined) vars.push(`  --c-${name}-${prop}: ${c[prop]};`);
  }
}

const css = `/* 생성 파일: ${source} → scripts/design-tokens.mjs. 손으로 고치지 않는다. */
@theme {
${lines.join("\n")}
}

:root {
${vars.join("\n")}
}
`;
writeFileSync(resolve(root, target), css);
console.log(
  `${target}: 색 ${Object.keys(tokens.colors).length}, 글자 ${Object.keys(tokens.typography).length}, 컴포넌트 크기 ${vars.length}`,
);
