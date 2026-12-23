import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { FeedItem } from "./item";
import { rememberedLoginItem, rememberLoginItem } from "./login-item";

const KEY = "login_item";

// vitest는 node에서 돌아 sessionStorage가 없다. Map으로 가짜를 둔다
function fakeStorage() {
  const map = new Map<string, string>();
  return {
    map,
    getItem: vi.fn((k: string) => map.get(k) ?? null),
    setItem: vi.fn((k: string, v: string) => void map.set(k, v)),
    removeItem: vi.fn((k: string) => void map.delete(k)),
  };
}

let storage: ReturnType<typeof fakeStorage>;
beforeEach(() => {
  storage = fakeStorage();
  vi.stubGlobal("sessionStorage", storage);
});
afterEach(() => vi.unstubAllGlobals());

const item = (over: Partial<FeedItem> = {}): FeedItem => ({
  id: "3f1c2b4a-8d6e-4f7a-9b0c-1d2e3f4a5b6c",
  category: "book",
  title: "겨울 독서 모임",
  imageUrl: null,
  startsOn: "2026-12-21",
  endsOn: null,
  place: "마포중앙도서관 소장",
  tags: ["신청 필요"],
  ...over,
});

describe("rememberedLoginItem", () => {
  it("정상 항목은 그대로 돌려준다", () => {
    const a = item({ imageUrl: "https://example.com/a.jpg" });
    rememberLoginItem(a);
    expect(rememberedLoginItem()).toEqual(a);
  });

  it("아무것도 없으면 null", () => {
    expect(rememberedLoginItem()).toBeNull();
  });

  it("깨진 JSON이면 null", () => {
    storage.map.set(KEY, "{");
    expect(rememberedLoginItem()).toBeNull();
  });

  it("저장소를 읽을 수 없으면 null", () => {
    storage.getItem.mockImplementation(() => {
      throw new Error("SecurityError");
    });
    expect(rememberedLoginItem()).toBeNull();
  });
});

describe("rememberLoginItem", () => {
  it("null을 넣으면 지운다", () => {
    rememberLoginItem(item());
    rememberLoginItem(null);
    expect(storage.map.has(KEY)).toBe(false);
    expect(rememberedLoginItem()).toBeNull();
  });

  it("setItem이 실패하면 이전 항목이 남지 않는다", () => {
    rememberLoginItem(item({ title: "A" }));
    storage.setItem.mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });
    rememberLoginItem(item({ id: "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d", title: "B" }));
    expect(storage.map.has(KEY)).toBe(false);
    expect(rememberedLoginItem()).toBeNull();
  });
});
