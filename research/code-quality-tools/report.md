# 코드 품질 도구: Tailwind·Zod·Biome·knip·TS strict

기준일 2026-12-05. 질문: 에이전트가 짠 코드에서 슬롭(안 쓰는 코드, 경계 밖 검증 남발, 제각각 스타일)을 기계로 걸러 낼 도구는 무엇이고, 실제로 어떻게 쓰나.

## 공식 문서 (이번에 연 페이지)
| 도구 | 확인한 내용 | URL |
|---|---|---|
| Tailwind CSS | 디자인 토큰을 `@theme` 안의 테마 변수로 두면 그 변수로 유틸리티 클래스가 생긴다 | https://tailwindcss.com/docs/theme |
| DESIGN.md CLI | `export --format css-tailwind DESIGN.md > theme.css`로 토큰을 Tailwind 테마로 내보낸다 (json-tailwind·dtcg도 있음) | https://github.com/google-labs-code/design.md |
| DESIGN.md CLI 소스 | `css-tailwind`는 Tailwind v4 `@theme` 블록을 낸다(`json-tailwind`는 v3). 내보내는 항목은 colors·fontFamily·fontSize·lineHeight·letterSpacing·fontWeight·borderRadius·spacing뿐, motion·components·그림자는 없음 | packages/cli/src/commands/export.ts, packages/cli/src/linter/tailwind/v4/serialize.ts |
| shadcn/ui | 기본 theme는 neutral, 고를 수 있는 base color도 모두 회색 계열(Neutral·Stone·Zinc 등). 기본 primary는 `oklch(0.205 0 0)`(거의 검정). CSS 변수로 바꿀 수는 있음 | https://ui.shadcn.com/docs/theming |
| create-next-app | Tailwind가 기본값, 린터는 `--eslint` / `--biome` / `--no-linter` 중 고른다 | https://nextjs.org/docs/app/api-reference/cli/create-next-app |
| Zod | `.parse`는 유효하면 타입이 붙은 값을 돌려주고, `.safeParse`는 try/catch 없이 성공·실패 결과를 준다. 타입은 `z.infer`로 스키마에서 뽑는다 | https://zod.dev/basics |
| Biome | `biome init`이 포매터·린터·assist를 권장 설정으로 켠다. 확인은 `biome check` 하나 | https://biomejs.dev/installation/quick-start/ |
| knip | 안 쓰는 의존성·export·파일을 보고한다. Node 20.19 이상 | https://knip.dev/overview/getting-started |
| TypeScript | `strict`는 strict 계열 검사를 모두 켠다 | https://www.typescriptlang.org/tsconfig/#strict |

## GitHub 실사례 (CLAUDE.md 원문을 연 것)
| 저장소 (별, 최근 푸시) | 무엇 | 막는가 |
|---|---|---|
| firecrawl/firecrawl (2026-12-05) | 커밋 전 knip, 실패를 `--no-verify`로 넘기지 말고 예전 것이라도 고치라고 지시 | pre-commit에서 막음 |
| kokonut-labs/kokonutui (2.4k, 2026-12-05) | `check:changed` = Biome + 타입 검사 + knip을 푸시 전마다. "아무도 안 쓰는 파일·패키지를 더하지 말 것, knip이 CI를 실패시킴" | CI에서 막음 |
| apollographql/apollo-client (19.8k, 2026-12-05) | `npm run knip`, TypeScript strict | CI |
| thirdweb-dev/js (2026-12-03) | Biome이 기본 린터·포매터, 머지 전 타입 검사·Biome·테스트 통과 | CI |
| spree/spree (`research/harness-hook-examples`) | 커밋·푸시 때 Biome·타입 검사 훅, 실패 시 exit 2 | 훅에서 막음 |
| CoreBunch/Instatic (9.2k) | "타입 없는 경계마다 스키마 검증", 스키마가 타입의 원본 (Zod 대신 TypeBox) | 테스트로 막음 |
| NWACus/avy, muneebhashone/typescript-backend-toolkit | API 응답·요청을 Zod 스키마로 검증하고 타입을 스키마에서 뽑음 | |

## 정리
- 린트·안 쓰는 코드·타입 검사 세 가지를 한 명령으로 묶고 커밋·CI 전에 막는 방식이 실사례 4곳 이상에서 같다 [관행]
- 검증은 밖에서 들어오는 데이터에만 스키마로 하고 타입을 스키마에서 뽑는다 [공식: Zod + 관행: Instatic·avy]
- 토큰 → Tailwind 테마는 DESIGN.md CLI로 자동 변환된다 [공식]

## 확인 못 한 것
- DESIGN.md CLI를 이 저장소의 DESIGN.md로 실제로 돌린 출력 (로컬 `npx` 다운로드가 권한에서 막혀 소스 코드로만 확인). 조각 1 시작 때 내보내 본다
- Biome과 Next.js 전용 ESLint 규칙(next/core-web-vitals)의 차이
