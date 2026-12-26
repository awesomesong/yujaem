// 수집 한 번: 가져오기 → 고르기 → 저장 → 끝난 것·사라진 것 내리기 → 기록 (collection.md 1절)
import { todayInSeoul } from "../format";
import { allowedImage } from "../image-hosts";
import { type Alert, bookFailureMessage, brokenTextMessage, hasBrokenText, unclearFeeMessage } from "./alert";
import { type UploadRaw, withRawData } from "./raw-data";
import {
  type CallIssue,
  type CycleReport,
  type ItemDraft,
  isRejected,
  type LibraryList,
  type RegionCodeLookup,
  type RegionLookup,
  type RejectReason,
  type Source,
} from "./types";

export type CollectRun = {
  sourceId: string;
  startedAt: Date;
  finishedAt: Date;
  received: number;
  free: number;
  inserted: number;
  updated: number;
  rejected: Partial<Record<RejectReason, number>>;
  markedEnded: number;
  markedGone: number;
  /** 풀리지 않은 HTML 문자가 남은 채 저장한 항목의 제목. 보여 주되 알림을 보낸다 */
  brokenText: string[];
  /** 실패했거나 오래 걸린 출처 호출. 지금은 책(정보나루)만 남긴다 */
  callIssues: CallIssue[];
  /** 요금 글이 애매해 거른 행사('제목 | 요금 글') */
  unclearFees?: string[];
  error: string | null;
};

/** 저장소. 실제는 Supabase(store-supabase.ts), 테스트는 메모리(store-memory.ts) */
export interface ItemStore {
  /** 실제 수집만 응답을 보관한다. dry 실행은 메모리 저장소를 쓴다. */
  uploadRaw?: UploadRaw;
  /** 이 출처의 항목 id → 저장된 원본. 바뀌었는지 비교한다 */
  existing(sourceId: string): Promise<Map<string, unknown>>;
  /** 새 항목은 넣고, 바뀐 항목은 칸을 고치고, 받은 항목은 모두 last_seen_at = now.
   *  status는 받은 항목 중 gone과, 끝나는 날이 오늘 이후이거나 없는 ended만 visible로 되살린다. hidden은 건드리지 않는다 */
  write(
    sourceId: string,
    change: { insert: ItemDraft[]; update: ItemDraft[]; seen: string[] },
    now: Date,
    today: string,
  ): Promise<void>;
  /** 한국 날짜 오늘보다 먼저 끝난 visible·duplicate 항목 → ended */
  markEnded(sourceId: string, today: string): Promise<number>;
  /** 이번 실행 전 마지막으로 본 visible·duplicate 항목 → gone */
  markGone(sourceId: string, seenBefore: Date): Promise<number>;
  lastSuccessCount(sourceId: string): Promise<number | null>;
  /** 지난번 성공한 실행이 남긴 unclearFees. 새로 거른 것만 알리는 데 쓴다 */
  lastUnclearFees?(sourceId: string): Promise<string[]>;
  /** 여러 출처에 같은 행사(제목·시작일·시·군·구)가 있으면 하나만 visible, 나머지는 duplicate */
  markDuplicates?(): Promise<void>;
  /** 바퀴 출처(책): 지난 실행이 남긴 자리 */
  cursor?(sourceId: string): Promise<string | null>;
  /** 바퀴 출처(책): 저장해 둔 도서관 목록과 이번에 이어 받을 목록 쪽 */
  libraryList?(sourceId: string): Promise<LibraryList>;
  /** 바퀴 출처(책): 도서관 목록을 맞추고(바퀴가 끝나면 그 바퀴에 안 나온 도서관을 지운다), 소장 줄을 바꾸고 지역 목록을 맞추고, 소장 0곳인 책을 gone으로. gone 수를 돌려준다 */
  syncHoldings?(
    sourceId: string,
    change: { report: CycleReport; holdings: { sourceItemId: string; libCode: string; rank: number }[] },
    now: Date,
  ): Promise<number>;
  saveRun(run: CollectRun, success: boolean): Promise<void>;
}

type CollectOptions = {
  region: RegionLookup;
  regionCode?: RegionCodeLookup;
  now?: () => Date;
  alert?: Alert;
  /** 요금이 애매해 뺀 행사만 다른 채널로 보낼 때. 없으면 alert로 보낸다 */
  feeAlert?: Alert;
};

export function collect(source: Source, store: ItemStore, options: CollectOptions): Promise<CollectRun> {
  return withRawData(source.id, store.uploadRaw, () => runCollect(source, store, options));
}

async function runCollect(
  source: Source,
  store: ItemStore,
  { region, regionCode, now = () => new Date(), alert, feeAlert = alert }: CollectOptions,
): Promise<CollectRun> {
  const startedAt = now();
  const today = todayInSeoul(startedAt);
  const run: CollectRun = {
    sourceId: source.id,
    startedAt,
    finishedAt: startedAt,
    received: 0,
    free: 0,
    inserted: 0,
    updated: 0,
    rejected: {},
    markedEnded: 0,
    markedGone: 0,
    brokenText: [],
    callIssues: [],
    error: null,
  };

  let success = false;
  let fetched = false;
  try {
    // 1·2. 가져오고 고르기. 같은 항목이 두 번 오면 뒤의 것
    const existing = await store.existing(source.id);
    const drafts = new Map<string, ItemDraft>();
    const unclear = new Set<string>();
    let report: CycleReport | null = null;
    const ctx = { today, region, regionCode };
    const cursor = source.cycle ? ((await store.cursor?.(source.id)) ?? null) : undefined;
    const libraryList = source.cycle ? await store.libraryList?.(source.id) : undefined;
    const fetchCtx = {
      today,
      existing,
      regions: ctx,
      cursor,
      libraryList,
      report: (r: CycleReport) => (report = r),
      callIssue: (issue: CallIssue) => run.callIssues.push(issue),
    };
    for await (const page of source.fetchPages(fetchCtx)) {
      for (const raw of page) {
        run.received++;
        const result = source.normalize(raw, ctx);
        if (isRejected(result)) {
          run.rejected[result.rejected] = (run.rejected[result.rejected] ?? 0) + 1;
          if (result.unclearFee) unclear.add(result.unclearFee);
        } else {
          // 허용 목록에 없는 사진 서버는 글자 표지로(next/image가 오류를 내지 않게)
          const image = allowedImage(result.imageUrl);
          // 같은 책이 여러 도서관에서 오면 소장 도서관을 합친다
          const before = drafts.get(result.sourceItemId)?.holdings;
          drafts.set(result.sourceItemId, {
            ...result,
            imageUrl: image,
            imageLicense: image ? result.imageLicense : null,
            ...(before && result.holdings ? { holdings: [...before, ...result.holdings] } : {}),
          });
        }
      }
    }
    fetched = true;
    run.free = drafts.size;
    run.unclearFees = [...unclear];
    run.brokenText = [...drafts.values()].filter((d) => hasBrokenText(d.title, d.placeName)).map((d) => d.title);

    // 3. 저장
    const insert: ItemDraft[] = [];
    const update: ItemDraft[] = [];
    for (const draft of drafts.values()) {
      if (!existing.has(draft.sourceItemId)) insert.push(draft);
      else if (stableJson(existing.get(draft.sourceItemId)) !== stableJson(draft.raw)) update.push(draft);
    }
    await store.write(source.id, { insert, update, seen: [...drafts.keys()] }, startedAt, today);
    run.inserted = insert.length;
    run.updated = update.length;

    // 4. 끝난 것 내리기
    run.markedEnded = await store.markEnded(source.id, today);

    // 5. 사라진 것 내리기. 바퀴 출처(책)는 소장 도서관이 0곳이 된 책만(collection.md 2절)
    const last = await store.lastSuccessCount(source.id);
    if (source.cycle) {
      const done = report as CycleReport | null;
      if (!done || !store.syncHoldings) throw new Error("바퀴 출처가 끝 보고를 남기지 않음");
      for (const [reason, n] of Object.entries(done.skipped))
        run.rejected[reason as RejectReason] = (run.rejected[reason as RejectReason] ?? 0) + (n ?? 0);
      const holdings = [...drafts.values()].flatMap((d) =>
        (d.holdings ?? []).map((h) => ({ sourceItemId: d.sourceItemId, ...h })),
      );
      run.markedGone = await store.syncHoldings(source.id, { report: done, holdings }, startedAt);
    } else if (last === null || run.received >= last / 2) {
      run.markedGone = await store.markGone(source.id, startedAt);
    } else {
      run.error = `받은 수 ${run.received}건이 지난 성공 ${last}건의 절반 아래라 사라진 것 내리기를 건너뜀`;
    }

    // 출처끼리 같은 행사는 하나만 보이게(collection.md 3절)
    await store.markDuplicates?.();
    success = true;
  } catch (e) {
    run.error = e instanceof Error ? e.message : String(e);
  }

  // 6. 기록. 새로 거른 애매한 요금은 이번 기록을 남기기 전에 지난 기록과 견준다
  const messages: { send?: Alert; text: string }[] = [];
  if (run.brokenText.length > 0) messages.push({ send: alert, text: brokenTextMessage(source.id, run.brokenText) });
  if (feeAlert && success && run.unclearFees?.length) {
    try {
      const known = new Set(await store.lastUnclearFees?.(source.id));
      const fresh = run.unclearFees.filter((l) => !known.has(l));
      if (fresh.length > 0) messages.push({ send: feeAlert, text: unclearFeeMessage(source.id, fresh) });
    } catch (e) {
      console.error("지난 수집 기록 읽기 실패", e);
    }
  }
  // 바퀴 출처(책)를 받다가 멈추면 다음 날도 같은 자리에서 멈출 수 있어 알린다. 저장하다 멈춘 것은 지난 책이 그대로라고 할 수 없다
  if (source.cycle && !fetched && run.error)
    messages.push({ send: alert, text: bookFailureMessage(source.id, run.error) });
  run.finishedAt = now();
  await store.saveRun(run, success && run.error === null);

  // 7. 깨진 글자, 새로 거른 애매한 요금 알림. 알림이 실패해도 수집은 성공한 그대로 둔다
  for (const { send, text } of messages) {
    try {
      await send?.(text);
    } catch (e) {
      console.error("수집 알림 실패", e);
    }
  }
  return run;
}

/** 키 순서와 상관없는 JSON. Postgres jsonb는 키 순서를 바꿔 저장하므로 그대로 비교하면 늘 달라 보인다 */
export function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableJson(v)}`).join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}
