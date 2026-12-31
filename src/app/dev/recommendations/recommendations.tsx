"use client";

import { AppHeader } from "@components/app-header";
import { CategoryFilter } from "@components/category-filter";
import { FeedCard } from "@components/feed-card";
import { FeedIntro, FeedResults } from "@components/feed-layout";
import { FeedList } from "@components/feed-list";
import { SaveButton } from "@components/save-button";
import { SearchBar } from "@components/search-bar";
import { SiteFooter } from "@components/site-footer";
import { useState } from "react";
import type { CategoryFilterValue } from "@/lib/categories";
import { ITEMS, SAMPLE_REGION, SAMPLE_SIDOS, SHOWCASE_TODAY } from "../components/fixtures";

// 배치 확인용. 추천 순위를 만들거나 서비스에 저장하지 않는다.
const noop = () => {};

export function Recommendations() {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<CategoryFilterValue>("all");
  const items = ITEMS.filter(
    (item) => (!item.endsOn || item.endsOn >= SHOWCASE_TODAY) && (selected === "all" || selected === item.category),
  );
  return (
    <>
      <AppHeader
        region={SAMPLE_REGION}
        sidos={SAMPLE_SIDOS}
        account={null}
        onRegionChange={noop}
        onRequestLogin={noop}
        onLogout={noop}
      />
      <main>
        <FeedIntro title="추천">
          <SearchBar value={query} onChange={setQuery} onSubmit={noop} />
        </FeedIntro>
        <CategoryFilter selected={selected} onSelect={setSelected} />
        <FeedResults category={selected === "all" ? null : selected} total={items.length}>
          <FeedList>
            {items.map((item) => (
              <FeedCard
                key={item.id}
                item={item}
                href="#"
                today={SHOWCASE_TODAY}
                saveButton={<SaveButton saved={false} onToggle={noop} />}
              />
            ))}
          </FeedList>
        </FeedResults>
      </main>
      <SiteFooter />
    </>
  );
}
