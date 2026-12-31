"use client";

import { AccountPage } from "@components/account-menu";
import { AppHeader } from "@components/app-header";
import { CategoryFilter } from "@components/category-filter";
import { ConfirmDialog } from "@components/confirm-dialog";
import { EmptyState, emptyPrimary, emptySecondary } from "@components/empty-state";
import { FeedCard } from "@components/feed-card";
import { FeedIntro, FeedResults, SearchExtras } from "@components/feed-layout";
import { FeedList } from "@components/feed-list";
import { FeedLoading } from "@components/feed-loading";
import { ItemDetail } from "@components/item-detail";
import { LoginSheet } from "@components/login-sheet";
import { SaveButton } from "@components/save-button";
import { SaveHeart } from "@components/save-heart";
import { SearchBar } from "@components/search-bar";
import { SearchConditions } from "@components/search-conditions";
import { SearchSuggestions } from "@components/search-suggestions";
import { SiteFooter } from "@components/site-footer";
import { Toast } from "@components/toast";
import { useState } from "react";
import { LOAD_FAILED, noResults, OFFLINE, PAGE_NOT_FOUND } from "@/lib/empty-copy";
import type { FeedItem } from "@/lib/item";
import { placeName } from "@/lib/regions";
import { WithdrawContent, WithdrawHeader } from "../../account/withdraw/withdraw-parts";
import { ClearEndedButton, SortMenu } from "../../saved/saved-parts";
import { SavedMain, SavedSections } from "../../saved/saved-sections";
import {
  ITEMS,
  SAMPLE_ACCOUNT,
  SAMPLE_QUERY,
  SAMPLE_REGION,
  SAMPLE_SIDOS,
  SHOWCASE_TODAY,
  SOON,
  SUGGESTIONS,
} from "../components/fixtures";
import type { Kind } from "./screens";

// 보드는 상태를 보여 주기만 한다. 로그인·저장·탈퇴 요청을 보내지 않는다.
const noop = () => {};
const ongoing = [SOON, ITEMS[2], ITEMS[4], ITEMS[0], ITEMS[1], ITEMS[3], ITEMS[5]];
const ended = [ITEMS[7]];
const place = placeName(SAMPLE_REGION, SAMPLE_SIDOS);

// 원본 기기 크기는 유지하고, 짧은 화면은 보드에서 푸터 끝까지만 보인다.
function fitFooter(node: HTMLDivElement | null) {
  const frame = window.frameElement;
  const panel = frame?.parentElement;
  const height = Number(frame?.getAttribute("height"));
  if (!node || !panel || !height) return;
  const observer = new ResizeObserver(() => {
    const bottom = node.getBoundingClientRect().bottom + window.scrollY;
    panel.style.setProperty("--board-height", String(Math.min(bottom, height)));
  });
  observer.observe(document.body);
  return () => {
    observer.disconnect();
    panel.style.removeProperty("--board-height");
  };
}

function WithdrawPreview() {
  const [confirmed, setConfirmed] = useState(false);
  return (
    <>
      <WithdrawHeader pending={false} />
      <WithdrawContent
        account={SAMPLE_ACCOUNT}
        savedCount={ongoing.length + ended.length}
        providers={["kakao"]}
        pending={false}
        confirmed={confirmed}
        setConfirmed={setConfirmed}
        onWithdraw={noop}
      />
    </>
  );
}

export function Preview({ kind }: { kind: Kind }) {
  if (kind === "feed-loading" || kind === "saved-loading")
    return <FeedLoading variant={kind === "feed-loading" ? "feed" : "saved"} />;
  if (kind === "account" || kind === "logout")
    return (
      <>
        <AccountPage
          account={SAMPLE_ACCOUNT}
          savedCount={ongoing.length + ended.length}
          onBack={noop}
          onLogout={noop}
          onWithdraw={noop}
        />
        <ConfirmDialog open={kind === "logout"} onOpenChange={noop} title="로그아웃할까요?" onConfirm={noop} />
      </>
    );
  const saved = ["saved", "saved-empty", "sort", "clear", "removed"].includes(kind);
  const header = (
    <AppHeader
      region={SAMPLE_REGION}
      sidos={SAMPLE_SIDOS}
      onRegionChange={noop}
      account={saved || kind === "added" || kind === "menu" || kind === "withdraw" ? SAMPLE_ACCOUNT : null}
      openPanel={kind === "menu" ? "account" : kind === "region" ? "region" : undefined}
      onRequestLogin={noop}
      onLogout={noop}
      onWithdraw={noop}
    />
  );
  if (kind === "withdraw")
    return (
      <>
        <div className="hidden md:block">{header}</div>
        <WithdrawPreview />
      </>
    );
  if (kind === "detail" || kind === "course") {
    const item =
      kind === "course"
        ? { ...ITEMS[1], targetText: "일반인", originalSite: "국립국악원", credit: "공공데이터포털" }
        : {
            ...ITEMS[0],
            timeText: "10:00~17:00 (휴무일 없음)",
            targetText: "누구나",
            originalSite: "서울문화포털",
            credit: "서울문화포털",
          };
    return (
      <ItemDetail
        header={header}
        item={{ ...item, libraries: [], originalUrl: "#" }}
        savedLink={
          <button type="button" aria-label="저장함" className="flex size-11 items-center justify-center">
            <SaveHeart on />
          </button>
        }
        saveButton={<SaveButton variant="detail" saved={false} onToggle={noop} />}
      />
    );
  }
  const card = (item: FeedItem, isEnded = false) => (
    <FeedCard
      key={item.id}
      item={item}
      today={SHOWCASE_TODAY}
      href="#"
      ended={isEnded}
      showDday={saved && !isEnded}
      saveButton={
        <SaveButton
          saved={saved ? !(kind === "removed" && item === ongoing[0]) : kind === "added" && item === ITEMS[0]}
          onToggle={noop}
        />
      }
    />
  );
  if (saved)
    return (
      <>
        {header}
        <SavedMain>
          <SavedSections
            ongoing={kind === "saved-empty" ? [] : ongoing}
            ended={kind === "saved-empty" ? [] : ended}
            card={card}
            sortMenu={<SortMenu sort="ending" open={kind === "sort"} onSort={noop} />}
            clearEnded={<ClearEndedButton count={ended.length} defaultOpen={kind === "clear"} onConfirm={noop} />}
          />
        </SavedMain>
        {kind === "removed" && (
          <Toast
            open
            duration={Infinity}
            onOpenChange={noop}
            message="저장함에서 뺐어요"
            action={{ label: "되돌리기", onClick: noop }}
          />
        )}
      </>
    );
  const error =
    kind === "failed"
      ? LOAD_FAILED
      : kind === "offline"
        ? OFFLINE
        : kind === "missing"
          ? PAGE_NOT_FOUND
          : kind === "empty"
            ? noResults(place, "서울 전체 보기")
            : null;
  const empty = error && (
    <EmptyState
      {...error}
      titleAs={kind === "missing" ? "h1" : "h2"}
      primary={
        <button type="button" className={emptyPrimary}>
          {error.primary}
        </button>
      }
      secondary={
        error.secondary && (
          <button type="button" className={emptySecondary}>
            {error.secondary}
          </button>
        )
      }
    />
  );
  if (kind === "missing")
    return (
      <>
        {header}
        <main className="md:mx-auto md:max-w-container">{empty}</main>
      </>
    );
  const searching = kind === "results";
  const query = searching ? SAMPLE_QUERY : "";
  const selected = searching ? "exhibition" : "all";
  const items = ITEMS.filter(
    (item) =>
      (!item.endsOn || item.endsOn >= SHOWCASE_TODAY) &&
      (kind !== "covers" || !item.imageUrl) &&
      (selected === "all" || item.category === selected),
  );
  const reason =
    kind === "login-save" ? "save" : kind === "login-saved" ? "saved-list" : kind === "login" ? "login" : null;
  return (
    <>
      {header}
      <main>
        <FeedIntro place={place} q={query}>
          <SearchBar value={query} onChange={noop} onSubmit={noop} />
        </FeedIntro>
        <CategoryFilter selected={selected} onSelect={noop} />
        {selected !== "all" && (
          <SearchExtras>
            <SearchConditions
              conditions={[
                { kind: "category", slug: selected },
                { kind: "region", label: "서울 마포구" },
              ]}
              onRemove={noop}
            />
            <SearchSuggestions suggestions={SUGGESTIONS} onPick={noop} />
          </SearchExtras>
        )}
        {kind === "failed" || kind === "offline" ? (
          <div className="md:mx-auto md:max-w-container">{empty}</div>
        ) : (
          <FeedResults total={empty ? 0 : items.length} searching={searching}>
            {empty || <FeedList>{items.map((item) => card(item))}</FeedList>}
          </FeedResults>
        )}
      </main>
      <div ref={fitFooter} className="[&>footer]:mb-0">
        <SiteFooter />
      </div>
      {reason && (
        <LoginSheet
          open
          onOpenChange={noop}
          reason={reason}
          pendingItem={reason === "save" ? ITEMS[0] : null}
          onLogin={noop}
        />
      )}
      {kind === "added" && (
        <Toast
          open
          duration={Infinity}
          onOpenChange={noop}
          message="저장했어요"
          action={{ label: "저장함 보기", chevron: true, onClick: noop }}
        />
      )}
    </>
  );
}
