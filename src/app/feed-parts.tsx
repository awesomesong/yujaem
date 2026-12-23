"use client";

// 피드·상세·저장함의 클라이언트 부분. 검색은 주소의 q로 단어 검색(임시, 조각 7에서 자연어 검색을 붙인다)
import { AppHeader } from "@components/app-header";
import { CategoryFilter } from "@components/category-filter";
import { FeedCard } from "@components/feed-card";
import { SaveButton } from "@components/save-button";
import { SaveHeart } from "@components/save-heart";
import { useSaves } from "@components/saves-provider";
import { SearchBar } from "@components/search-bar";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { CategoryFilterValue, CategorySlug } from "@/lib/categories";
import type { FeedPage } from "@/lib/feed-db";
import { feedHref } from "@/lib/feed-href";
import { goBack } from "@/lib/go-back";
import type { FeedItem } from "@/lib/item";
import { REGION_COOKIE, type Region, regionValue, type Sido } from "@/lib/regions";
import { useHydrated } from "@/lib/use-media-query";

/** 지역을 고르면 그 지역 피드로 간다(분야·검색어는 그대로) */
export function FeedHeader({
  region,
  sidos,
  category = null,
  q = null,
}: {
  region: Region;
  sidos: Sido[];
  category?: CategorySlug | null;
  q?: string | null;
}) {
  const router = useRouter();
  const saves = useSaves();
  return (
    <AppHeader
      region={region}
      sidos={sidos}
      onRegionChange={(next) => router.push(feedHref({ region: next, category, q }))}
      account={saves.account}
      onRequestLogin={saves.requestLogin}
      onLogout={saves.requestLogout}
      onWithdraw={() => router.push("/account/withdraw")}
    />
  );
}

/** 검색어를 주소의 q로 보낸다(지역·분야는 그대로). 비우고 찾거나 X로 지우면 q를 뺀다 */
export function FeedSearch({
  region,
  category,
  q,
}: {
  region: Region;
  category: CategorySlug | null;
  q: string | null;
}) {
  const router = useRouter();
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

export function FeedCategories({
  selected,
  region,
  q,
}: {
  selected: CategoryFilterValue;
  region: Region;
  q: string | null;
}) {
  const router = useRouter();
  return (
    <CategoryFilter
      selected={selected}
      onSelect={(slug) =>
        router.push(feedHref({ region, category: slug === "all" ? null : slug, q }), { scroll: false })
      }
    />
  );
}

/** 보고 있는 지역을 이 기기에 1년 기억한다(다음 방문의 기본 지역) */
export function RememberRegion({ region }: { region: Region }) {
  const value = regionValue(region);
  useEffect(() => {
    // biome-ignore lint/suspicious/noDocumentCookie: 서버가 읽는 단순한 쿠키 하나라 Cookie Store API 대신 씀
    document.cookie = `${REGION_COOKIE}=${value}; max-age=31536000; path=/; samesite=lax`;
  }, [value]);
  return null;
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
  today,
}: {
  next: string | null;
  category: string | null;
  region: string;
  q: string | null;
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
  }, [sentinel, cursor, category, region, q]);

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
