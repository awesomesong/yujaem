#!/usr/bin/env node
// 띄운 앱의 API 경계에 잘못된 입력을 보내, 서버 오류(5xx)·바깥 주소로 보내기·인증 없이 통과가 없는지 잰다.
// 쓰는 법: node .claude/skills/api-boundary/scripts/probe-api.mjs [기준 주소, 기본 http://localhost:3100]
// 결과: test-results/api-probe/<시각>/report.md, 실패가 하나라도 있으면 exit 1
// 새 route·쿼리를 만들면 아래 CASES에 잘못된 입력을 더한다.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const BASE = (process.argv[2] ?? process.env.BASE_URL ?? "http://localhost:3100").replace(/\/$/, "");
const UUID = "00000000-0000-4000-8000-000000000000";
const cursor = (raw) => Buffer.from(raw).toString("base64url");

// expect: 함수(res) → 실패 이유 문자열 또는 null
const no5xx = (res) => (res.status >= 500 ? `서버 오류 ${res.status}` : null);
const status = (want) => (res) => (res.status === want ? null : `${want} 기대, ${res.status} 받음`);
const sameOrigin = (res) => {
  const loc = res.headers.get("location");
  if (!loc) return no5xx(res);
  return new URL(loc, BASE).origin === new URL(BASE).origin ? null : `바깥 주소로 보냄: ${loc}`;
};

const CASES = [
  // /feed/more: 커서·분야·지역은 주소창에서 바로 바꿀 수 있는 바깥 입력
  { name: "피드 이어 받기: 커서 없음", path: "/feed/more", expect: status(200) },
  { name: "피드 이어 받기: 엉터리 커서", path: "/feed/more?cursor=garbage", expect: no5xx },
  { name: "피드 이어 받기: 없는 날짜 2026-99-99", path: `/feed/more?cursor=${cursor(`2026-99-99|${UUID}`)}`, expect: no5xx },
  { name: "피드 이어 받기: 없는 날짜 2026-02-30", path: `/feed/more?cursor=${cursor(`2026-02-30|${UUID}`)}`, expect: no5xx },
  { name: "피드 이어 받기: uuid 아닌 id", path: `/feed/more?cursor=${cursor(`2026-12-05|${"-".repeat(36)}`)}`, expect: no5xx },
  { name: "피드 이어 받기: 필터 문법 끼워 넣기", path: `/feed/more?cursor=${cursor("2026-12-05|x),id.gt.0")}`, expect: no5xx },
  { name: "피드 이어 받기: 없는 분야·지역", path: "/feed/more?category=nope&region=99999", expect: no5xx },
  // 수집 cron: CRON_SECRET 없이는 401
  { name: "수집: 인증 없음", path: "/api/cron/collect/seoul-culture", expect: status(401) },
  { name: "수집: 틀린 비밀값", path: "/api/cron/collect/seoul-culture", headers: { authorization: "Bearer wrong" }, expect: status(401) },
  { name: "수집: 정부24 인증 없음", path: "/api/cron/collect/gov24", expect: status(401) },
  { name: "원문 점검: 인증 없음", path: "/api/cron/check-originals", expect: status(401) },
  { name: "원문 점검: 틀린 비밀값 + dry", path: "/api/cron/check-originals?dry=1", headers: { authorization: "Bearer wrong" }, expect: status(401) },
  { name: "가입 전 계정 정리: 인증 없음", path: "/api/cron/clean-unjoined", expect: status(401) },
  { name: "수집: 온통청년 인증 없음", path: "/api/cron/collect/youth-policy", expect: status(401) },
  { name: "검색 기억 지우기: 인증 없음", path: "/api/cron/prune-search-cache", expect: status(401) },
  { name: "검색 기억 지우기: 틀린 비밀값", path: "/api/cron/prune-search-cache", headers: { authorization: "Bearer wrong" }, expect: status(401) },
  { name: "검색 기억 지우기: 빈 비밀값", path: "/api/cron/prune-search-cache", headers: { authorization: "Bearer " }, expect: status(401) },
  { name: "피드 이어 받기: 취업 + 지역", path: "/feed/more?category=job&region=11440", expect: status(200) },
  // 검색(조각 7): q·drop·커서는 주소창 입력. 실제 AI를 부르지 않게 가짜 AI 쿠키를 붙인다(개발 서버에서만 듣는다)
  { name: "검색 추천: q 없음", path: "/search/suggestions", headers: { cookie: "yujaem-fake-ai=1" }, expect: status(200) },
  { name: "검색 추천: 아주 긴 q", path: `/search/suggestions?q=${"가".repeat(1000)}`, headers: { cookie: "yujaem-fake-ai=1" }, expect: no5xx },
  { name: "검색 추천: 필터 문법·없는 지역·엉터리 drop", path: `/search/suggestions?q=${encodeURIComponent("),id.gt.0 OR -")}&region=99999&category=nope&drop=kw:,region,%00`, headers: { cookie: "yujaem-fake-ai=1" }, expect: no5xx },
  { name: "검색 결과: 문법 글자 q + 엉터리 drop", path: `/?q=${encodeURIComponent("(전시 OR -) *")}&drop=kw:${"x".repeat(50)},date,nope`, headers: { cookie: "yujaem-fake-ai=1" }, expect: no5xx },
  { name: "검색 이어 받기: 엉터리 검색 커서", path: `/feed/more?q=${encodeURIComponent("서울 전시")}&cursor=${cursor(`s|9|-1|2026-02-30|${UUID}`)}`, headers: { cookie: "yujaem-fake-ai=1" }, expect: no5xx },
  { name: "검색 이어 받기: 필터 문법 검색 커서", path: `/feed/more?q=a&cursor=${cursor("s|0|1|2026-12-05|x),id.gt.0")}`, headers: { cookie: "yujaem-fake-ai=1" }, expect: no5xx },
  // 로그인 콜백: next는 같은 사이트 안으로만
  { name: "로그인 콜백: //바깥 주소 next", path: "/auth/callback?next=//evil.example/x", expect: sameOrigin },
  { name: "로그인 콜백: /\\바깥 주소 next", path: "/auth/callback?next=/%5Cevil.example", expect: sameOrigin },
  { name: "로그인 콜백: 엉터리 code", path: "/auth/callback?code=garbage&next=/", expect: sameOrigin },
  { name: "로그인 콜백: /..// 바깥 주소 next", path: "/auth/callback?next=/..//evil.example", expect: sameOrigin },
  { name: "로그인 콜백: 탭 + 바깥 주소 next", path: "/auth/callback?next=/%09/evil.example", expect: sameOrigin },
  { name: "로그인 콜백: 탭 + 깨진 주소 next", path: "/auth/callback?next=/%09/%5B", expect: sameOrigin },
  { name: "상세: 대시 36개 id는 404", path: `/items/${"-".repeat(36)}`, expect: (res) => (res.status === 404 ? null : `404가 아니라 ${res.status}`) },
  // 상세: 주소의 id
  { name: "상세: uuid 아닌 id", path: "/items/not-a-uuid", expect: no5xx },
  { name: "상세: 없는 uuid", path: `/items/${UUID}`, expect: no5xx },
];

const rows = [];
let failed = 0;
for (const c of CASES) {
  let reason;
  let got = "";
  try {
    const res = await fetch(BASE + c.path, { headers: c.headers, redirect: "manual" });
    got = String(res.status);
    reason = c.expect(res);
  } catch (e) {
    reason = `요청 실패: ${e instanceof Error ? e.message : e}`;
  }
  if (reason) failed++;
  rows.push(`| ${reason ? "실패" : "통과"} | ${c.name} | \`${c.path}\` | ${got} | ${reason ?? ""} |`);
}

const dir = join("test-results", "api-probe", new Date().toISOString().replace(/[:.]/g, "-"));
mkdirSync(dir, { recursive: true });
const report = [
  `# API 경계 점검 (${BASE})`,
  "",
  `실패 ${failed} / 전체 ${CASES.length}`,
  "",
  "| 결과 | 무엇 | 요청 | 응답 | 이유 |",
  "|---|---|---|---|---|",
  ...rows,
  "",
].join("\n");
writeFileSync(join(dir, "report.md"), report);
console.log(report);
console.log(`보고서: ${join(dir, "report.md")}`);
process.exit(failed ? 1 : 0);
