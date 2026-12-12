// 그림 원본(docs/design/)을 public/design/으로 복사한다. 원본은 한 곳에만 두고, 복사본은 git에 올리지 않는다.
// predev·prebuild에서 돈다.
import { cpSync, mkdirSync, rmSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const target = resolve(root, "public/design");
const sources = {
  categories: "docs/design/assets/categories",
  covers: "docs/design/assets/covers",
  // 견본 화면과 가짜 출처의 사진 자리: 전시·공연 동작 사진의 마지막 장면(실제 사진처럼 보이게)
  samples: "docs/design/assets/samples",
  states: "docs/design/mockups/error-icons",
  // 표지 스프라이트만. prompts.json·manifest.json은 빌드가 읽는 원본이라 내보내지 않는다
  wiggle: "docs/design/assets/wiggle",
};

rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });
for (const [name, from] of Object.entries(sources)) {
  cpSync(resolve(root, from), resolve(target, name), {
    recursive: true,
    filter: (src) => !src.endsWith(".json"),
  });
}
