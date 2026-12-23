"use client";

// 한 줄 알림을 하나씩 차례로 보인다(로그인 → 저장)
import { useCallback, useState } from "react";

export type Notice = {
  message: string;
  action?: { label: string; onClick: () => void; chevron?: boolean };
  duration?: number;
};

/**
 * 한 줄 알림 차례. key는 바꿀 때마다 1씩 늘어 Toast를 새로 그린다(이전 알림의 타이머에 끌려가지 않게).
 * 알림 하나를 띄울 때나 여러 개를 차례로 띄울 때나 replaceNotices 하나를 거친다
 */
export type NoticeQueue<N> = { key: number; list: readonly N[] };

/** 지금 차례를 통째로 바꾼다. 빈 목록이면 알림을 닫는다 */
export function replaceNotices<N>(queue: NoticeQueue<N>, list: readonly N[]): NoticeQueue<N> {
  return { key: queue.key + 1, list };
}

/** 앞 알림이 닫혔다: 다음 것을 연다 */
export function nextNotice<N>(queue: NoticeQueue<N>): NoticeQueue<N> {
  return { key: queue.key + 1, list: queue.list.slice(1) };
}

export function useNoticeQueue() {
  const [queue, setQueue] = useState<NoticeQueue<Notice>>({ key: 0, list: [] });
  /** 차례를 통째로 바꾼다. 어떤 경로든 이것을 거쳐 key가 바뀌고 Toast가 새로 그려진다 */
  const showNotices = useCallback((list: readonly Notice[]) => setQueue((q) => replaceNotices(q, list)), []);
  /** 알림 하나만(또는 null이면 닫기) */
  const setNotice = useCallback((n: Notice | null) => showNotices(n ? [n] : []), [showNotices]);
  const closeNotice = useCallback(() => setQueue((q) => nextNotice(q)), []);
  return { notice: queue.list[0] ?? null, noticeKey: queue.key, showNotices, setNotice, closeNotice };
}
