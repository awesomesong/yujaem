import { expect, it } from "vitest";
import { type CheckStore, type CheckTarget, checkOriginals } from "./check-originals";

const root = "https://lib.example/";
const library: CheckTarget = {
  kind: "library",
  id: "lib",
  title: "가 도서관",
  url: `${root}library`,
  flagged: true,
  hasTitle: false,
  failures: 0,
};
const network = (code: string) => new TypeError("fetch failed", { cause: { code } });

async function run(answers: (number | Error)[], targets = [library], budgetMs = 1000) {
  const urls: string[] = [];
  const agents: (string | null)[] = [];
  const saved = new Map<string, Parameters<CheckStore["save"]>[1]>();
  const sent: string[] = [];
  const report = await checkOriginals(
    {
      targets: async () => targets,
      save: async (target, result) => void saved.set(target.id, result),
      finish: async () => 0,
      saveRun: async () => {},
    },
    {
      gapMs: 0,
      budgetMs,
      clock: () => urls.length,
      alert: async (text) => void sent.push(text),
      fetcher: async (url, init) => {
        urls.push(String(url));
        agents.push(new Headers(init?.headers).get("user-agent"));
        const answer = answers.shift();
        if (answer instanceof Error) throw answer;
        return new Response(null, { status: answer ?? 500 });
      },
    },
  );
  return { urls, agents, saved, sent, report };
}

it("도서관과 행사에 크롬 접속 이름을 쓴다", async () => {
  const { agents } = await run([200, 200], [library, { ...library, kind: "item", id: "item", url: root }]);
  expect(agents).toEqual([expect.stringContaining("Chrome/"), expect.stringContaining("Chrome/")]);
});

it("같은 주소를 쓰는 행사에는 404, 도서관에는 경로 끝에 /를 붙인 결과만 쓴다", async () => {
  const url = `${library.url}?branch=1`;
  const { urls, saved, report } = await run(
    [404, 200],
    [
      { ...library, url, kind: "item", id: "item", flagged: false },
      { ...library, url },
      { ...library, url, id: "lib2" },
    ],
  );
  const homepage = `${library.url}/?branch=1`;
  expect(urls).toEqual([url, homepage]);
  expect(saved.get("item")).toMatchObject({ flagged: true });
  expect(saved.get("lib")).toMatchObject({ flagged: false, homepage });
  expect(report.restored.map((hit) => hit.url)).toEqual([homepage, homepage]);
});

it("다시 404면 같은 사이트 첫 화면을 저장하고 다른 도서관과 한 번만 연다", async () => {
  const { urls, saved } = await run([404, 404, 200], [library, { ...library, id: "lib2", url: root }]);
  expect(urls).toEqual([library.url, `${library.url}/`, root]);
  expect(saved.get("lib")).toMatchObject({ homepage: root, flagged: false });
  expect(saved.get("lib2")?.flagged).toBe(false);
});

it.each(["ECONNRESET", "UND_ERR_CONNECT_TIMEOUT", "ECONNREFUSED"])("HTTP %s면 HTTPS를 확인한다", async (code) => {
  const url = "http://lib.example/";
  const { urls, saved } = await run([network(code), 200], [{ ...library, url }]);
  expect(urls).toEqual([url, root]);
  expect(saved.get("lib")).toMatchObject({ flagged: false, homepage: root });
});

it.each([
  [403, "403"],
  [503, "503"],
  [new DOMException("timeout", "TimeoutError"), "시간 초과"],
  [network("UND_ERR_CONNECT_TIMEOUT"), "시간 초과"],
  [network("UNABLE_TO_VERIFY_LEAF_SIGNATURE"), "인증서 오류"],
] as const)("세 번째 실패: %s면 숨김을 유지하고 슬랙에 %s 표시", async (answer, reason) => {
  const { urls, sent, saved } = await run([answer], [{ ...library, failures: 2 }]);
  expect(urls).toEqual([library.url]);
  expect(saved.get("lib")).toMatchObject({ failures: 3, flagged: true });
  expect(sent[0]).toContain(`(${reason})`);
});

it("HTTPS도 막히면 주소를 바꾸지 않고 마지막 실패 이유를 알린다", async () => {
  const url = "http://lib.example/";
  const { sent, saved } = await run([network("ECONNRESET"), 400], [{ ...library, url, failures: 2 }]);
  expect(saved.get("lib")).not.toHaveProperty("homepage");
  expect(sent[0]).toContain("(400)");
});

it("이미 세 번 이상 실패한 도서관은 새 규칙 첫 점검에서만 이유를 보낸다", async () => {
  const target = { ...library, failures: 5, sourceHomepage: null };
  const error = network("UNABLE_TO_VERIFY_LEAF_SIGNATURE");
  expect((await run([error], [target])).sent[0]).toContain("(인증서 오류)");
  expect((await run([error], [{ ...target, sourceHomepage: library.url }])).sent).toHaveLength(0);
});

it("첫 화면도 404면 숨긴다", async () => {
  const { urls, saved } = await run([404, 404], [{ ...library, url: `${library.url}/`, flagged: false }]);
  expect(urls).toEqual([`${library.url}/`, root]);
  expect(saved.get("lib")).toMatchObject({ flagged: true });
});

it.each([410, network("ENOTFOUND")])("%s는 바로 숨긴다", async (answer) => {
  const { urls, saved } = await run([answer], [{ ...library, flagged: false }]);
  expect(urls).toEqual([library.url]);
  expect(saved.get("lib")?.flagged).toBe(true);
});

it("재시도 전에 시간이 다 되면 미완료 도서관을 숨기거나 저장하지 않는다", async () => {
  const { urls, saved } = await run([404], [{ ...library, flagged: false }], 1);
  expect(urls).toEqual([library.url]);
  expect(saved.size).toBe(0);
});
