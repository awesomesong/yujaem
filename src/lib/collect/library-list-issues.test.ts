import { afterEach, expect, it, vi } from "vitest";
import { collect } from "./run";
import { librarySource } from "./sources/library";
import { memoryStore } from "./store-memory";

const marker = "fixture+marker/=";
const region = () => ({ sidoCode: "11", sigunguCode: "11440" });
function run(alert?: (message: string) => Promise<void>) {
  return collect(librarySource(marker, { perSecond: Infinity, retryPauseMs: 0 }), memoryStore().store, {
    region,
    alert,
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("세 번째 요청의 느린 오류를 네트워크 시간까지 포함해 한 번만 기록한다", async () => {
  let time = Date.now();
  vi.spyOn(Date, "now").mockImplementation(() => time);
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(new Response(""))
    .mockResolvedValueOnce(new Response(" "))
    .mockImplementation(() => {
      time += 12000;
      return new Response("<error>한도 초과</error>");
    });
  vi.stubGlobal("fetch", fetch);
  const result = await run();
  expect(fetch).toHaveBeenCalledTimes(3);
  expect(result.callIssues.map(({ tries, kind, ms }) => [tries, kind, ms])).toEqual([
    [1, "빈 응답", 0],
    [2, "빈 응답", 0],
    [3, "그 밖의 오류", 12000],
  ]);
});

it("본문이 있지만 XML로 읽지 못하면 빈 응답으로 세지 않는다", async () => {
  vi.stubGlobal("fetch", async () => new Response("Service unavailable"));
  const result = await run();
  expect(result.callIssues.map((i) => i.kind)).toEqual(Array(4).fill("그 밖의 오류"));
});

it("첫 쪽이 비면 실행을 중단하고 호출 실패도 남긴다", async () => {
  vi.stubGlobal("fetch", async () => new Response("<numFound>0</numFound>"));
  const result = await run();
  expect(result.error).toContain("목록이 비었음");
  expect(result.callIssues).toMatchObject([{ target: "도서관 목록 1쪽", kind: "그 밖의 오류" }]);
});

it("중간 쪽이 비면 앞서 받은 도서관으로 계속하되 누락된 쪽을 남긴다", async () => {
  vi.stubGlobal("fetch", async (url: string) => {
    if (url.includes("loanItemSrchByLib")) return Response.json({ response: { docs: [] } });
    const lib =
      "<lib><libCode>111001</libCode><libName>도서관</libName><address>서울 마포구</address><homepage>https://lib.example.org</homepage></lib>";
    return new Response(`<numFound>100</numFound><libs>${url.includes("pageNo=1") ? lib : ""}</libs>`);
  });
  const result = await run();
  expect(result.error).toBeNull();
  expect(result.callIssues).toMatchObject([{ target: "도서관 목록 2쪽", kind: "그 밖의 오류" }]);
});

it("최종 오류와 알림에도 원문·인코딩 키가 남지 않는다", async () => {
  const alert = vi.fn(async () => {});
  vi.stubGlobal("fetch", async () => new Response(`<error>인증 실패 ${marker} ${encodeURIComponent(marker)}</error>`));
  const result = await run(alert);
  expect(result.error).toContain("인증 실패");
  expect(alert).toHaveBeenCalledOnce();
  const saved = JSON.stringify([result, alert.mock.calls]);
  expect(saved.includes(marker) || saved.includes(encodeURIComponent(marker))).toBe(false);
});
