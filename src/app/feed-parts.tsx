"use client";

// 피드·상세·저장함의 클라이언트 부분. 검색은 주소의 q(+ 뺀 조건 drop), 조건은 서버가 search/resolve.ts로 정한다
import { AppHeader } from "@components/app-header";
import { CategoryFilter } from "@components/category-filter";
import { FeedCard } from "@components/feed-card";
import { SaveButton } from "@components/save-button";
import { SaveHeart } from "@components/save-heart";
import { useSaves } from "@components/saves-provider";
import { SearchBar } from "@components/search-bar";
import { SearchConditions } from "@components/search-conditions";
import { SearchSuggestions } from "@components/search-suggestions";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { CategoryFilterValue, CategorySlug } from "@/lib/categories";
import type { FeedPage } from "@/lib/feed-db";
import { feedHref } from "@/lib/feed-href";
import { goBack } from "@/lib/go-back";
import type { FeedItem } from "@/lib/item";
import { NATIONWIDE, type Region, regionValues, type SearchRegion, type Sido } from "@/lib/regions";
import { type Droppable, type SearchCondition, withPickedCategory, withPickedRegion } from "@/lib/search/resolve";
import { useHydrated } from "@/lib/use-media-query";
import { useSearchRegion } from "./search-region";

/** 검색 중 지역을 고르면 검색어와 다른 조건을 유지하고 지역만 바꾼다 */
export function FeedHeader({
  region,
  sidos,
  category = null,
  q = null,
  drop = [],
}: {
  q?: string | null;
  drop?: readonly Droppable[];
  region: Region;
  sidos: Sido[];
  category?: CategorySlug | null;
}) {
  const router = useRouter();
  const saves = useSaves();
  return (
    <AppHeader
      region={useSearchRegion(region)}
      sidos={sidos}
      onRegionChange={(next) => router.push(feedHref({ region: next, category, q, drop: withPickedRegion(drop) }))}
      account={saves.account}
      onRequestLogin={saves.requestLogin}
      onLogout={saves.requestLogout}
      onWithdraw={() => router.push("/account/withdraw")}
    />
  );
}

/** 검색어를 주소의 q로 보낸다(지역·분야는 그대로). 비우고 찾거나 X로 지우면 q를 뺀다 */
export function FeedSearch({
  region: initial,
  category,
  q,
}: {
  region: Region;
  category: CategorySlug | null;
  q: string | null;
}) {
  const router = useRouter();
  const region = useSearchRegion(initial);
  const [query, setQuery] = useState(q ?? "");
  // 주소의 q가 바뀌면(뒤로 가기 등) 검색 칸을 다시 채운다. key로 새로 만들면 칸이 바뀌어 X 뒤 포커스를 잃는다
  // https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes
  const [shownQ, setShownQ] = useState(q);
  if (q !== shownQ) {
    setShownQ(q);
    setQuery(q ?? "");
  }
  return (
    <SearchBar
      value={query}
      onChange={setQuery}
      onSubmit={(value) => router.push(feedHref({ region, category, q: value.trim() || null }), { scroll: false })}
      // 칸만 비우면 주소의 q와 걸러진 결과가 남아 보이지 않는 검색어가 된다
      onClear={() => q && router.push(feedHref({ region, category, q: null }), { scroll: false })}
    />
  );
}

/**
 * 검색 결과의 알아들은 조건 딱지. X를 누르면 그 조건을 뺀 주소로 다시 찾는다(지역은 전국, 분야는 모든 분야로 넓힘).
 * 검색어의 분야를 통째로 빼면 고른 분야도 함께 지운다: 남겨 두면 그 분야로 찾는다(resolve.ts)
 */
export function SearchResultConditions({
  conditions,
  region,
  category,
  q,
  drop,
}: {
  conditions: { condition: SearchCondition; drop: Droppable }[];
  region: SearchRegion;
  category: CategorySlug | null;
  q: string;
  drop: readonly Droppable[];
}) {
  const router = useRouter();
  if (conditions.length === 0) return null;
  return (
    <SearchConditions
      conditions={conditions.map((c) => c.condition)}
      onRemove={(index) => {
        const removed = conditions[index].drop;
        router.push(
          feedHref({
            region: removed === "region" ? NATIONWIDE : region,
            category: removed === "category" || removed.startsWith("category:") ? null : category,
            q,
            drop: [...drop, removed],
          }),
          { scroll: false },
        );
      }}
    />
  );
}

/** 문장으로 더 찾기(서버가 고른 추천). 누르면 그 문장으로 새로 찾는다(뺀 조건은 지운다) */
export function SearchSuggestionPicks({
  suggestions,
  region,
  category,
}: {
  suggestions: string[];
  region: SearchRegion;
  category: CategorySlug | null;
}) {
  const router = useRouter();
  return (
    <SearchSuggestions
      suggestions={suggestions}
      onPick={(text) => router.push(feedHref({ region, category, q: text }), { scroll: false })}
    />
  );
}

/** 단어 검색의 추천: 결과를 먼저 보이고 추천만 뒤에 받는다. 실패하거나 없으면 줄을 숨긴다. 조건을 뺀 검색에는 줄이 없어(search/plan.ts) 뺀 조건은 보내지 않는다 */
export function SearchSuggestionsLoader({
  q,
  region,
  category,
}: {
  q: string;
  region: SearchRegion;
  category: CategorySlug | null;
}) {
  const [suggestions, setSuggestions] = useState<string[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ q, region: regionValues(region) });
    if (category) params.set("category", category);
    fetch(`/search/suggestions?${params}`, { signal: controller.signal })
      .then((res) => (res.ok ? (res.json() as Promise<{ suggestions: string[] }>) : { suggestions: [] }))
      .then((body) => setSuggestions(body.suggestions))
      .catch(() => {});
    return () => controller.abort();
  }, [q, region, category]);
  return <SearchSuggestionPicks suggestions={suggestions} region={region} category={category} />;
}

/**
 * 분야 막대. 검색 중에 누르면 검색어는 그대로 두고 분야만 바꾼다: 검색어 속 분야 이름은 빼고(drop의 category) 누른 분야로 찾는다.
 * 이미 켜진 분야를 누르면 그대로 둔다
 */
export function FeedCategories({
  selected,
  region,
  q = null,
  drop = [],
}: {
  selected: CategoryFilterValue;
  region: SearchRegion;
  q?: string | null;
  drop?: readonly string[];
}) {
  const router = useRouter();
  return (
    <CategoryFilter
      selected={selected}
      onSelect={(slug) => {
        if (slug === selected) return;
        router.push(feedHref({ region, category: slug === "all" ? null : slug, q, drop: withPickedCategory(drop) }), {
          scroll: false,
        });
      }}
    />
  );
}

export function ItemSaveButton({ item, variant }: { item: FeedItem; variant?: "card" | "detail" }) {
  const saves = useSaves();
  return <SaveButton saved={saves.isSaved(item.id)} onToggle={() => saves.toggle(item)} variant={variant} />;
}

export function FeedCardLink({
  item,
  today,
  showDday,
  ended,
}: {
  item: FeedItem;
  today: string;
  showDday?: boolean;
  ended?: boolean;
}) {
  return (
    <FeedCard
      item={item}
      href={`/items/${item.id}`}
      today={today}
      showDday={showDday}
      ended={ended}
      saveButton={<ItemSaveButton item={item} />}
    />
  );
}

/** 휴대폰 상세 머리줄의 저장함 하트. 로그인 전이면 로그인 창 */
export function SavedListLink({ className }: { className: string }) {
  const saves = useSaves();
  const router = useRouter();
  // 로그인 전에는 준비 전에 누르면 로그인 창이 열리지 않고 눌림이 사라지므로 준비될 때까지 누를 수 없게 둔다(머리줄과 같다)
  const hydrated = useHydrated();
  return (
    <button
      type="button"
      aria-label="저장함"
      disabled={!saves.account && !hydrated}
      className={className}
      onClick={() => (saves.account ? router.push("/saved") : saves.requestLogin("saved-list"))}
    >
      <SaveHeart on />
    </button>
  );
}

/** 격자 끝에 닿으면 다음 쪽을 붙인다. 더 없으면 멈추고, 실패하면 잠시 뒤 다시 시도한다 */
export function FeedMore({
  next,
  category,
  region,
  q,
  drop = [],
  state = null,
  today,
}: {
  next: string | null;
  category: string | null;
  region: string;
  q: string | null;
  drop?: readonly string[];
  /** 검색이면 첫 쪽이 정한 조건(search/state.ts). 다음 쪽이 같은 조건으로 이어진다 */
  state?: string | null;
  today: string;
}) {
  const [items, setItems] = useState<FeedItem[]>([]);
  const [cursor, setCursor] = useState(next);
  // 실패할 때마다 올려 끝 표시를 새로 붙인다(새 요소를 관찰하므로 끝에 머물러 있어도 다시 시도)
  const [attempt, setAttempt] = useState(0);
  const [sentinel, setSentinel] = useState<HTMLDivElement | null>(null);
  const loading = useRef(false);

  useEffect(() => {
    if (!sentinel || !cursor) return;
    const observer = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting || loading.current) return;
        loading.current = true;
        const params = new URLSearchParams({ cursor, region });
        if (category) params.set("category", category);
        if (q) params.set("q", q);
        if (q && drop.length > 0) params.set("drop", drop.join(","));
        if (state) params.set("s", state);
        try {
          const res = await fetch(`/feed/more?${params}`);
          if (!res.ok) throw new Error(String(res.status));
          const page = (await res.json()) as FeedPage;
          setItems((prev) => [...prev, ...page.items]);
          setCursor(page.next);
          loading.current = false;
        } catch {
          setTimeout(() => {
            loading.current = false;
            setAttempt((n) => n + 1);
          }, 3000);
        }
      },
      { rootMargin: "600px 0px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [sentinel, cursor, category, region, q, drop, state]);

  return (
    <>
      {items.map((item) => (
        <FeedCardLink key={item.id} item={item} today={today} />
      ))}
      {cursor && <div key={attempt} ref={setSentinel} aria-hidden className="col-span-full h-px" />}
    </>
  );
}

/**
 * 뒤로: 앞 화면이 이 사이트면 돌아가고, 아니면 fallback(기본 피드)으로(goBack).
 * onNavigate는 일반 클릭에만 불려, Ctrl·Cmd+클릭과 휠 클릭은 fallback을 새 탭으로 연다(Next.js Link 문서 onNavigate)
 */
export function BackButton({
  className,
  children,
  label,
  fallback = "/",
  disabled = false,
}: {
  className: string;
  children: React.ReactNode;
  label?: string;
  fallback?: string;
  /** 되돌릴 수 없는 일을 처리하는 동안 막는다(탈퇴하는 중) */
  disabled?: boolean;
}) {
  const router = useRouter();
  return (
    <Link
      href={fallback}
      aria-label={label}
      aria-disabled={disabled || undefined}
      className={`${className} aria-disabled:cursor-not-allowed aria-disabled:opacity-40`}
      onNavigate={(e) => {
        e.preventDefault();
        if (!disabled) goBack(router, fallback);
      }}
    >
      {children}
    </Link>
  );
}
