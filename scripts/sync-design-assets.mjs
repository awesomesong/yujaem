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
  states: "docs/design/mockups/error-icons",
};

rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });
for (const [name, from] of Object.entries(sources)) {
  cpSync(resolve(root, from), resolve(target, name), { recursive: true });
}
