# 실제 화면과 견본은 무엇을 함께 쓰나?

유잼의 [피드](../../src/app/page.tsx), [컴포넌트 견본](../../src/app/dev/components/showcase.tsx), [디자인 보드](../../src/app/dev/board/preview.tsx)는 제목에 `FeedIntro`, 검색 칸에 `SearchBar`를 쓴다. [자동 검사](../../e2e/design-board.spec.ts)는 세 곳의 제목 위치·너비·글자 크기·굵기와 검색 입력칸 높이를 비교한다. 전체 화면이 같은지는 이 검사로 알 수 없다.

## 공개 코드에서 확인한 사례

| 프로젝트 | 같은 구현을 쓰는 곳 |
|---|---|
| WordPress | [대시보드](https://github.com/WordPress/gutenberg/blob/91b49c68b904783b266ca59cfe1df29cbe9638a6/routes/dashboard/stage.tsx#L72)와 [견본](https://github.com/WordPress/gutenberg/blob/91b49c68b904783b266ca59cfe1df29cbe9638a6/packages/admin-ui/src/page/stories/index.story.tsx#L11)이 같은 [페이지 틀](https://github.com/WordPress/gutenberg/blob/91b49c68b904783b266ca59cfe1df29cbe9638a6/packages/admin-ui/src/index.ts)을 쓴다. |
| Grafana | [사용자 생성 화면](https://github.com/grafana/grafana/blob/ff0e715aecc037890af750d5c7175c9cb52a9fdb/public/app/features/admin/UserCreatePage.tsx#L8)과 [견본](https://github.com/grafana/grafana/blob/ff0e715aecc037890af750d5c7175c9cb52a9fdb/packages/grafana-ui/src/components/Button/Button.story.tsx#L8)이 같은 [버튼](https://github.com/grafana/grafana/blob/ff0e715aecc037890af750d5c7175c9cb52a9fdb/packages/grafana-ui/src/index.ts)을 쓴다. |
| GitHub Primer | [페이지 틀](https://github.com/primer/react/blob/2f986cc5312033fffa0a242eb08feb61e11f0861/packages/react/src/PageLayout/PageLayout.tsx)에 너비와 여백의 기본값을 두고 [여러 배치 예시](https://github.com/primer/react/blob/2f986cc5312033fffa0a242eb08feb61e11f0861/packages/react/src/PageLayout/PageLayout.examples.stories.tsx)에서 불러온다. |

[WordPress](https://github.com/WordPress/gutenberg/blob/91b49c68b904783b266ca59cfe1df29cbe9638a6/.github/workflows/storybook-check.yml)와 [Grafana](https://github.com/grafana/grafana/blob/ff0e715aecc037890af750d5c7175c9cb52a9fdb/.github/workflows/deploy-storybook-preview.yml)는 견본이 빌드되는지 검사한다. 모든 새 페이지에 공통 컴포넌트 사용을 강제하는지는 확인하지 못했다.

공식 문서: [Next.js 공통 레이아웃](https://nextjs.org/docs/app/getting-started/layouts-and-pages) · [Storybook 컴포넌트 견본](https://storybook.js.org/docs/writing-stories) · [Primer 페이지 구성](https://primer.style/product/components/page-layout/)
