# 설정 준비 후 빌드 — b60cd73

`pnpm build` 종료 0. 21/21 생성. 아래는 설정 준비 후의 표다. 준비 전과 달라진 행은 `/search/suggestions` 하나다(○ 1h/1d → ƒ).

비교용 기록: 설정 준비 전 `pnpm build` (Next.js 16.5.0 Turbopack, 종료 0)에서는 환경 변수 누락 메시지가 발생했다. `next start -H 127.0.0.1 -p 3210`의 `GET /`는 HTTP 200이지만 ‘목록을 불러오지 못했어요’를 포함했다. 정상 피드 성능의 표본에서 제외한다.

```text
Route (app)                       Revalidate  Expire
┌ ◐ /                                     1h      1d
├ ◐ /_not-found                           1h      1d
├ ◐ /account                              1h      1d
├ ◐ /account/withdraw                     1h      1d
├ ƒ /api/cron/check-originals
├ ƒ /api/cron/clean-unjoined
├ ƒ /api/cron/collect/[source]
├ ƒ /api/cron/prune-search-cache
├ ○ /apple-icon.png
├ ƒ /auth/callback
├ ◐ /dev/components                       1h      1d
├ ƒ /feed/more
├ ○ /icon.svg
├   /items/[id]                           1h      1d
├ ○ /opengraph-image.png
├ ◐ /privacy                              1h      1d
├ ○ /robots.txt
├ ◐ /saved                                1h      1d
├ ƒ /search/suggestions
├ ○ /sitemap.xml
└ ◐ /terms                                1h      1d
ƒ Proxy (Middleware)
○  (Static)             prerendered as static content
◐  (Partial Prerender)  prerendered as static HTML with dynamic server-streamed content
ƒ  (Dynamic)            server-rendered on demand
```
