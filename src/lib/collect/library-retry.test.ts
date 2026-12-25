import { expect, it } from "vitest";
import { type CheckStore, type CheckTarget, checkOriginals, readOriginal } from "./check-originals";

const root = "https://city.example/";
const url = `${root}branch`;
const lib: CheckTarget = {
  kind: "library",
  id: "1",
  title: "가 도서관",
  url,
  flagged: false,
  failures: 0,
  hasTitle: false,
};
const timeout = new DOMException("timeout", "TimeoutError");
async function check(answers: Record<string, number | string | Error>, targets = [lib]) {
  const saved: Parameters<CheckStore["save"]>[1][] = [];
  const messages: string[] = [];
  const calls: string[] = [];
  const report = await checkOriginals(
    {
      targets: async () => targets,
      save: async (_, r) => void saved.push(r),
      finish: async () => 0,
      saveRun: async () => {},
    },
    {
      gapMs: 0,
      alert: async (s) => void messages.push(s),
      fetcher: async (input) => {
        const address = String(input);
        calls.push(address);
        const a = answers[address] ?? 404;
        if (a instanceof Error) throw a;
        return typeof a === "number"
          ? new Response(null, { status: a })
          : new Response(a, { headers: { "content-type": "text/html" } });
      },
    },
  );
  return { saved, report, calls, text: messages.join("\n") };
}

it.each([200, 404])("저장한 대체 주소가 %i여도 복구된 원주소를 우선한다", async (code) => {
  const { saved } = await check({ [url]: 200, [root]: code }, [{ ...lib, url: root, sourceHomepage: url }]);
  expect(saved[0]).toMatchObject({ flagged: false, homepage: url });
});

it.each([404, 410, 503])("본문 취소 실패에도 %i 판정을 보존한다", async (status) => {
  const page = await readOriginal(
    url,
    async () =>
      new Response(
        new ReadableStream({
          start(c) {
            c.error(new Error("closed"));
          },
        }),
        { status },
      ),
  );
  expect(page).toMatchObject(status === 503 ? { state: "unknown", issue: "503" } : { state: "dead", status });
});

it.each([204, 205])("대체 주소가 %i면 저장하거나 복구하지 않는다", async (status) => {
  const { saved } = await check({ [`${url}/`]: status }, [{ ...lib, flagged: true }]);
  expect(saved[0].flagged).toBe(true);
  expect(saved[0].homepage).toBeUndefined();
});

it("저장된 HTTPS가 404여도 정보나루 HTTP가 시간 초과면 판정을 보류한다", async () => {
  const sourceHomepage = "http://city.example/";
  const { saved } = await check({ [sourceHomepage]: timeout }, [{ ...lib, url: root, sourceHomepage }]);
  expect(saved[0]).toMatchObject({ flagged: false, failures: 1 });
});

it("행사 원문의 204는 도서관 대체 주소 기준으로 바꾸지 않는다", async () => {
  const { saved } = await check({ [url]: 204 }, [{ ...lib, kind: "item" }]);
  expect(saved[0].failures).toBe(0);
});

it("일반 시청 첫 화면은 도서관으로 연결하지 않는다", async () => {
  const { saved } = await check({ [root]: "<title>시청</title><nav>도서관</nav>" });
  expect(saved[0].flagged).toBe(true);
  expect(saved[0].homepage).toBeUndefined();
});

it("도서관 첫 화면으로 바뀌면 두 주소를 알린다", async () => {
  const { saved, text } = await check({ [root]: "<title>통합도서관</title>" });
  expect(saved[0].homepage).toBe(root);
  expect(text).toContain(`${url} → ${root}`);
});

it.each([404, 410, 204])("HTTP 시간 초과 뒤 HTTPS %i는 원주소가 죽었다는 근거가 아니다", async (code) => {
  const http = "http://city.example/";
  const { saved } = await check({ [http]: timeout, [root]: code }, [{ ...lib, url: http }]);
  expect(saved[0]).toMatchObject({ flagged: false, failures: 1 });
});

it("실패 이유 옆에 해당 응답을 준 HTTPS 주소를 붙인다", async () => {
  const http = "http://city.example/";
  const { text } = await check({ [http]: timeout, [root]: 503 }, [{ ...lib, url: http, failures: 2 }]);
  expect(text).toContain(`(503) ${root}`);
});

it.each([403, 502, timeout])("대체 첫 화면의 %s가 원주소 404를 덮지 않는다", async (code) => {
  const { saved } = await check({ [root]: code });
  expect(saved[0].flagged).toBe(true);
});

it("이미 실패한 14곳 모두에 실패 이유를 붙인다", async () => {
  const targets = Array.from({ length: 14 }, (_, i) => ({
    ...lib,
    id: String(i),
    title: `분관${i}`,
    sourceHomepage: null,
    failures: 5,
  }));
  const { text, calls } = await check({ [url]: 503 }, targets);
  expect(calls).toEqual([url]);
  for (const t of targets) expect(text).toContain(`${t.title} (503)`);
});
