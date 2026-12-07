"use client";

// 피드·상세의 클라이언트 부분. 지역·검색·저장·로그인은 다음 조각에서 동작을 붙이고, 지금은 시안대로 자리만 보인다
import { AppHeader } from "@components/app-header";
import { CategoryFilter } from "@components/category-filter";
import { FeedCard } from "@components/feed-card";
import { SaveButton } from "@components/save-button";
import { SearchBar } from "@components/search-bar";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { CategoryFilterValue } from "@/lib/categories";
import type { FeedPage } from "@/lib/feed-db";
import type { FeedItem } from "@/lib/item";

const noop = () => {};

export function FeedHeader() {
  return (
    <AppHeader
      region={{ sido: "11", sigungu: null }}
      onRegionChange={noop}
      provider={null}
      onRequestLogin={noop}
      onLogout={noop}
      onWithdraw={noop}
    />
  );
}

export function FeedSearch() {
  const [query, setQuery] = useState("");
  return <SearchBar value={query} onChange={setQuery} onSubmit={noop} />;
}

export function FeedCategories({ selected }: { selected: CategoryFilterValue }) {
  const router = useRouter();
  return (
    <CategoryFilter
      selected={selected}
      onSelect={(slug) => router.push(slug === "all" ? "/" : `/?category=${slug}`, { scroll: false })}
    />
  );
}

export function InertSaveButton({ variant }: { variant?: "card" | "detail" }) {
  return <SaveButton saved={false} onToggle={noop} variant={variant} />;
}

export function FeedCardLink({ item, today }: { item: FeedItem; today: string }) {
  return <FeedCard item={item} href={`/items/${item.id}`} today={today} saveButton={<InertSaveButton />} />;
}

/** 격자 끝에 닿으면 다음 쪽을 붙인다. 더 없으면 멈추고, 실패하면 잠시 뒤 다시 시도한다 */
export function FeedMore({ next, category, today }: { next: string | null; category: string | null; today: string }) {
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
        const params = new URLSearchParams({ cursor });
        if (category) params.set("category", category);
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
  }, [sentinel, cursor, category]);

  return (
    <>
      {items.map((item) => (
        <FeedCardLink key={item.id} item={item} today={today} />
      ))}
      {cursor && <div key={attempt} ref={setSentinel} aria-hidden className="col-span-full h-px" />}
    </>
  );
}

/** 뒤로: 앞 화면이 이 사이트면 돌아가고, 바로 들어왔으면 피드로 */
export function BackButton({
  className,
  children,
  label,
}: {
  className: string;
  children: React.ReactNode;
  label?: string;
}) {
  const router = useRouter();
  return (
    <a
      href="/"
      aria-label={label}
      className={className}
      onClick={(e) => {
        if (document.referrer.startsWith(location.origin) && history.length > 1) {
          e.preventDefault();
          router.back();
        }
      }}
    >
      {children}
    </a>
  );
}
