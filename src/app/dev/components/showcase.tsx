"use client";

import { AccountPage } from "@components/account-menu";
import { AppHeader } from "@components/app-header";
import { CategoryFilter } from "@components/category-filter";
import { ConfirmDialog } from "@components/confirm-dialog";
import { ConsentSheet } from "@components/consent-sheet";
import { DetailActionBar } from "@components/detail-action-bar";
import { DetailInfo } from "@components/detail-info";
import { EmptyState, emptyPrimary, emptySecondary } from "@components/empty-state";
import { FeedCard } from "@components/feed-card";
import { FeedCardTextCover } from "@components/feed-card-text-cover";
import { FeedList } from "@components/feed-list";
import { FeedLoading } from "@components/feed-loading";
import { LibraryList } from "@components/library-list";
import { type LoginReason, LoginSheet } from "@components/login-sheet";
import { RegionPicker } from "@components/region-picker";
import { SaveButton } from "@components/save-button";
import { SaveHeart } from "@components/save-heart";
import { SearchBar } from "@components/search-bar";
import { SearchConditions } from "@components/search-conditions";
import { SearchSuggestions } from "@components/search-suggestions";
import { SectionHeader } from "@components/section-header";
import type { Provider } from "@components/social-symbol";
import { SourceLink } from "@components/source-link";
import { Toast } from "@components/toast";
import { useState } from "react";
import { CATEGORIES, type CategoryFilterValue, category } from "@/lib/categories";
import { type EmptyCopy, LOAD_FAILED, noResults, OFFLINE, PAGE_NOT_FOUND, SAVED_EMPTY } from "@/lib/empty-copy";
import { dateLine } from "@/lib/format";
import type { FeedItem } from "@/lib/item";
import { placeName, type Region } from "@/lib/regions";
import type { SearchCondition } from "@/lib/search/resolve";
import { SortMenu } from "../../saved/saved-parts";
import { ITEMS, SAMPLE_SIDOS, SHOWCASE_TODAY, SOON } from "./fixtures";

const EMPTY: EmptyCopy[] = [noResults("마포구", "서울 전체 보기"), SAVED_EMPTY, LOAD_FAILED, OFFLINE, PAGE_NOT_FOUND];

const SAMPLE_ACCOUNT = { name: "김유잼", email: "yujaem@example.com" };

type Confirm = "logout" | "withdraw" | "clear-ended" | null;
type ToastKind = "saved" | "unsaved" | null;

// 책 상세의 소장 도서관: 앞의 두 곳은 서울·부산, 전체는 시·도가 많아 막대를 옆으로 넘길 때
const LIBRARIES = (
  [
    ["서울", 3],
    ["부산", 2],
    ["전남광주", 4],
    ["대구", 2],
    ["인천", 1],
    ["대전", 2],
    ["울산", 1],
    ["세종", 1],
    ["경기", 14],
    ["강원", 2],
    ["충북", 1],
    ["충남", 1],
    ["전북", 1],
    ["경북", 2],
    ["경남", 2],
    ["제주", 1],
  ] as const
).map(([name, count]) => ({
  code: name,
  name,
  libraries: Array.from({ length: count }, (_, i) => ({
    code: `${name}${i}`,
    name: `가짜 ${name} ${i + 1}도서관`,
    area: `${name} 가짜구`,
  })),
}));

export function Showcase() {
  const [region, setRegion] = useState<Region>({
    sido: "11",
    sigungu: "11440",
  });
  const [provider, setProvider] = useState<Provider | null>(null);
  const [selected, setSelected] = useState<CategoryFilterValue>("all");
  const [saved, setSaved] = useState<Set<string>>(new Set(["2"]));
  const [login, setLogin] = useState<{
    reason: LoginReason;
    failure?: "cancelled" | "failed";
    item: FeedItem | null;
  } | null>(null);
  const [consent, setConsent] = useState<{ failure?: "terms-changed" } | null>(null);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [toast, setToast] = useState<ToastKind>(null);
  const [query, setQuery] = useState("이번 주말 마포에서 무료 전시");
  const [conditions, setConditions] = useState<SearchCondition[]>([
    { kind: "category", slug: "exhibition" },
    { kind: "region", label: "서울 마포구" },
    { kind: "date", label: "2026.12.12 ~ 2026.12.13" },
    { kind: "keyword", label: "사진전" },
  ]);

  const toggleSave = (item: FeedItem) => {
    if (!provider) {
      setLogin({ reason: "save", item });
      return;
    }
    const next = new Set(saved);
    const wasSaved = next.has(item.id);
    if (wasSaved) next.delete(item.id);
    else next.add(item.id);
    setSaved(next);
    setToast(wasSaved ? "unsaved" : "saved");
  };
  const saveButton = (item: FeedItem, variant: "card" | "detail" = "card") => (
    <SaveButton saved={saved.has(item.id)} onToggle={() => toggleSave(item)} variant={variant} />
  );
  const card = (item: FeedItem, showDday = false) => (
    <FeedCard
      key={item.id}
      item={item}
      href={`#item-${item.id}`}
      today={SHOWCASE_TODAY}
      saveButton={saveButton(item)}
      showDday={showDday}
    />
  );
  const detailItem = ITEMS[0];

  return (
    <div className="pb-40">
      {/* 시안 캔버스 CommonPhone·CommonPC와 같은 구성 */}
      <AppHeader
        region={region}
        sidos={SAMPLE_SIDOS}
        onRegionChange={setRegion}
        account={provider && SAMPLE_ACCOUNT}
        onRequestLogin={(reason) => setLogin({ reason, item: null })}
        onLogout={() => setConfirm("logout")}
        onWithdraw={() => setConfirm("withdraw")}
        savedHref="#SectionHeader"
        accountHref="#AccountMenu"
      />
      <CategoryFilter selected={selected} onSelect={setSelected} />
      <main className="px-margin-phone pt-2.5 md:mx-auto md:max-w-container md:px-margin md:pt-7">
        <h1 className="mb-4 text-headline-md md:mb-7 md:text-headline-display">
          오늘 {placeName(region, SAMPLE_SIDOS)}에서 무료로.
          <br className="md:hidden" /> <span className="text-on-surface-muted">돈 안 드는 것만</span>
        </h1>
        <div className="mb-3.5 hidden items-baseline gap-2.5 md:flex">
          <h2 className="text-title-lg">{selected === "all" ? "전체" : category(selected).name}</h2>
          <span className="text-label-xl text-on-surface-muted">397건</span>
        </div>
        <FeedList>{ITEMS.slice(0, 4).map((item) => card(item))}</FeedList>

        <Spec name="로그인 상태 바꾸기">
          <div className="flex flex-wrap gap-2">
            {(["kakao", "google", null] as const).map((p) => (
              <button
                key={String(p)}
                type="button"
                onClick={() => setProvider(p)}
                className={`h-11 rounded-full border px-4 text-title-md ${provider === p ? "border-on-surface" : "border-divider"}`}
              >
                {p ? `${p}로 로그인한 상태` : "로그인 전"}
              </button>
            ))}
          </div>
        </Spec>

        <Spec name="FeedCard">
          <p className="mb-4 text-body-sm text-on-surface-muted">
            사진 / 글자 표지 / 저장 on·off / 하루 행사 시간 / 책 / 상시 / 기간 종료
          </p>
          <FeedList>{ITEMS.map((item) => card(item))}</FeedList>
        </Spec>

        <Spec name="FeedCardTextCover">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
            {CATEGORIES.map((c, i) => (
              <div key={c.slug} className="relative aspect-[2/3] overflow-hidden rounded-md">
                <FeedCardTextCover
                  slug={c.slug}
                  title={
                    [
                      "데이터 분석 입문",
                      "겨울 골목 사진전과 함께하는 동네 산책",
                      "명사초청 특별 강연 - 사람과 도시를 바꾸는 생각",
                    ][i % 3]
                  }
                />
              </div>
            ))}
          </div>
        </Spec>

        <Spec name="SaveHeart · SaveButton">
          <div className="flex items-center gap-4">
            <SaveHeart on={false} />
            <SaveHeart on />
            {saveButton(ITEMS[0])}
            {saveButton(ITEMS[1])}
            {saveButton(ITEMS[0], "detail")}
            {saveButton(ITEMS[1], "detail")}
          </div>
        </Spec>

        <Spec name="SectionHeader">
          <SectionHeader
            title="저장함"
            count={8}
            action={
              // 저장함과 같은 정렬 메뉴(가짜 버튼이면 Enter로 열리는지 잴 수 없다). 고르면 저장함으로 간다
              <SortMenu sort="ending" />
            }
          />
          <FeedList>{[SOON, ITEMS[1], ITEMS[4]].map((item) => card(item, true))}</FeedList>
          <SectionHeader
            level="section"
            title="기간이 끝난 항목"
            count={1}
            action={
              <button
                type="button"
                onClick={() => setConfirm("clear-ended")}
                className="h-11 text-title-md text-on-surface-muted"
              >
                모두 지우기
              </button>
            }
          />
          <FeedList>{card(ITEMS[7])}</FeedList>
        </Spec>

        <Spec name="SearchBar · SearchConditions · SearchSuggestions">
          <div className="flex flex-col gap-4">
            <SearchBar value={query} onChange={setQuery} onSubmit={() => {}} />
            <SearchConditions
              conditions={conditions}
              onRemove={(i) => setConditions(conditions.filter((_, j) => j !== i))}
            />
            <SearchSuggestions
              suggestions={[
                "마포 청년 무료 강연",
                "난지한강공원 겨울 철새 관찰",
                "이번 주 무료 상영회",
                "홍대 무료 전시",
              ]}
              onPick={setQuery}
            />
            <p className="text-label-xl text-on-surface-muted">무료 항목 12개</p>
          </div>
        </Spec>

        <Spec name="LibraryList">
          <div className="grid gap-10 md:grid-cols-2">
            <div className="min-w-0 max-w-140">
              <LibraryList groups={LIBRARIES.slice(0, 2)} />
            </div>
            <div className="min-w-0 max-w-140">
              <LibraryList groups={LIBRARIES} />
            </div>
          </div>
        </Spec>

        <Spec name="DetailInfo · SourceLink · DetailActionBar">
          <div className="grid gap-8 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-14">
            <div className="flex justify-center rounded-lg bg-surface-section px-0 py-5 md:p-10">
              <div className="relative aspect-[2/3] w-49 overflow-hidden rounded-md md:w-full md:max-w-95">
                <FeedCardTextCover slug={ITEMS[2].category} title={ITEMS[2].title} />
              </div>
            </div>
            {/* transform이 있는 판 안에서는 휴대폰 고정 줄이 이 판 아래에 붙는다 */}
            <div className="relative flex max-w-140 transform-gpu flex-col gap-2 pb-24 md:gap-3 md:pt-2 md:pb-0">
              <span className={`text-label-lg md:text-title-md ${category(detailItem.category).ink}`}>
                {category(detailItem.category).name}
              </span>
              <h2 className="text-headline-md md:text-headline-display">{detailItem.title}</h2>
              <hr className="mt-2.5 mb-2 border-divider md:mt-4 md:mb-3" />
              <DetailInfo
                rows={[
                  { kind: "date", value: dateLine(detailItem) },
                  { kind: "time", value: "10:00~17:00 (휴무일 없음)" },
                  { kind: "place", value: detailItem.place },
                  { kind: "audience", value: "누구나" },
                ]}
              />
              <DetailActionBar
                endsOn={detailItem.endsOn}
                saveButton={saveButton(detailItem, "detail")}
                sourceLink={<SourceLink href="https://culture.seoul.go.kr" siteName="서울문화포털" />}
              />
              <p className="mt-3.5 text-label-sm text-on-surface-muted">
                정보 출처 <b className="ml-1.5 text-label-md text-on-surface">서울문화포털</b>
              </p>
            </div>
          </div>
        </Spec>

        <Spec name="RegionPicker">
          <div className="flex flex-wrap items-start gap-8">
            {/* 휴대폰 지역 고르기는 화면 높이(h-dvh)를 다 쓰므로 높이를 묶지 않는다(묶으면 아래 '확인'이 잘린다) */}
            <div className="w-full max-w-[390px] overflow-hidden rounded-lg border border-divider">
              <RegionPicker
                variant="phone"
                value={region}
                sidos={SAMPLE_SIDOS}
                onConfirm={setRegion}
                onClose={() => {}}
              />
            </div>
            {/* PC 판은 760px이라 그보다 넓은 폭에서만 보인다(768px에서는 본문 폭을 넘는다) */}
            <div className="hidden lg:block">
              <RegionPicker variant="pc" value={region} sidos={SAMPLE_SIDOS} onConfirm={setRegion} onClose={() => {}} />
            </div>
          </div>
        </Spec>

        <Spec name="LoginSheet · ConsentSheet · ConfirmDialog · Toast">
          <div className="flex flex-wrap gap-2">
            <OpenButton onClick={() => setLogin({ reason: "save", item: ITEMS[0] })}>로그인 창(저장 하트)</OpenButton>
            <OpenButton onClick={() => setLogin({ reason: "saved-list", item: null })}>로그인 창(저장함)</OpenButton>
            <OpenButton onClick={() => setLogin({ reason: "save", item: ITEMS[0], failure: "cancelled" })}>
              로그인 창(취소)
            </OpenButton>
            <OpenButton onClick={() => setLogin({ reason: "login", item: null, failure: "failed" })}>
              로그인 창(실패)
            </OpenButton>
            <OpenButton onClick={() => setConsent({})}>동의 창</OpenButton>
            <OpenButton onClick={() => setConsent({ failure: "terms-changed" })}>동의 창(약관 바뀜)</OpenButton>
            <OpenButton onClick={() => setConfirm("logout")}>로그아웃 확인</OpenButton>
            <OpenButton onClick={() => setConfirm("withdraw")}>회원 탈퇴 확인</OpenButton>
            <OpenButton onClick={() => setConfirm("clear-ended")}>모두 지우기 확인</OpenButton>
            <OpenButton onClick={() => setToast("saved")}>저장 알림</OpenButton>
            <OpenButton onClick={() => setToast("unsaved")}>뺀 알림</OpenButton>
          </div>
        </Spec>

        <Spec name="AccountMenu">
          <p className="mb-4 text-body-sm text-on-surface-muted">
            PC는 로그인한 상태에서 머리줄 계정 버튼. 아래는 휴대폰 내 계정 화면
          </p>
          <div className="w-full max-w-[390px] overflow-hidden rounded-lg border border-divider">
            <AccountPage
              account={SAMPLE_ACCOUNT}
              savedCount={saved.size}
              onBack={() => {}}
              onLogout={() => setConfirm("logout")}
              onWithdraw={() => setConfirm("withdraw")}
            />
          </div>
        </Spec>

        <Spec name="FeedLoading">
          <div className="max-h-[600px] overflow-hidden rounded-lg border border-divider">
            <FeedLoading />
          </div>
        </Spec>

        <Spec name="EmptyState">
          <div className="grid gap-4 md:grid-cols-2">
            {EMPTY.map((e) => (
              <div key={e.kind} className="rounded-lg border border-divider">
                <EmptyState
                  kind={e.kind}
                  title={e.title}
                  description={e.description}
                  primary={
                    <button type="button" className={emptyPrimary}>
                      {e.primary}
                    </button>
                  }
                  secondary={
                    e.secondary && (
                      <button type="button" className={emptySecondary}>
                        {e.secondary}
                      </button>
                    )
                  }
                />
              </div>
            ))}
          </div>
        </Spec>
      </main>

      <LoginSheet
        open={login !== null}
        onOpenChange={(open) => !open && setLogin(null)}
        reason={login?.reason}
        failure={login?.failure}
        pendingItem={login?.item}
        onLogin={(p) => {
          setProvider(p);
          if (login?.item) {
            setSaved(new Set(saved).add(login.item.id));
            setToast("saved");
          }
          setLogin(null);
        }}
      />
      <ConsentSheet
        open={consent !== null}
        onOpenChange={(open) => !open && setConsent(null)}
        pendingItem={ITEMS[0]}
        failure={consent?.failure}
        termsVersion="2026-12-25"
        pending={false}
        onJoin={() => {
          setSaved(new Set(saved).add(ITEMS[0].id));
          setToast("saved");
          setConsent(null);
        }}
      />
      <ConfirmDialog
        open={confirm === "logout"}
        onOpenChange={(open) => !open && setConfirm(null)}
        title="로그아웃할까요?"
        onConfirm={() => setProvider(null)}
      />
      <ConfirmDialog
        open={confirm === "withdraw"}
        onOpenChange={(open) => !open && setConfirm(null)}
        title="회원 탈퇴할까요?"
        description="저장한 항목이 모두 지워지고 되돌릴 수 없어요"
        onConfirm={() => setProvider(null)}
      />
      <ConfirmDialog
        open={confirm === "clear-ended"}
        onOpenChange={(open) => !open && setConfirm(null)}
        title="기간이 끝난 항목 1개를 지울까요?"
        onConfirm={() => {}}
      />
      <Toast
        open={toast === "saved"}
        onOpenChange={(open) => !open && setToast(null)}
        message="저장했어요"
        action={{ label: "저장함 보기", chevron: true, onClick: () => {} }}
      />
      <Toast
        open={toast === "unsaved"}
        onOpenChange={(open) => !open && setToast(null)}
        message="저장함에서 뺐어요"
        action={{ label: "되돌리기", onClick: () => {} }}
      />
    </div>
  );
}

function Spec({ name, children }: { name: string; children: React.ReactNode }) {
  const id = name.split(" ")[0];
  return (
    <section id={id} aria-labelledby={`${id}-name`} className="mt-16 border-t border-divider pt-6">
      <h2 id={`${id}-name`} className="mb-5 text-label-lg text-on-surface-muted">
        {name}
      </h2>
      {children}
    </section>
  );
}

function OpenButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="h-11 rounded-full bg-surface-section px-4 text-title-md">
      {children}
    </button>
  );
}
