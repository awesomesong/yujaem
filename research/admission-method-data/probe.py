"""출처마다 '예약·신청 없이 들어가는지'를 알 수 있는 칸이 있는지, 오늘 이후 무료 항목에서 실제 값을 센다.

조사용 스크립트(서비스 코드 아님). 키는 .env.local에서 읽고 출력에 쓰지 않는다.
실행: python3 "research/admission-method-data/probe.py" → notes/<날짜>.json
"""
import importlib.util, json, pathlib, re, datetime as dt
from collections import Counter

P = pathlib.Path(__file__).resolve().parents[1] / "실데이터 수집량 점검" / "probe.py"
spec = importlib.util.spec_from_file_location("probe", P); pr = importlib.util.module_from_spec(spec); spec.loader.exec_module(pr)
get, gokey, std_items, date_of, free, TODAY, T8 = pr.get, pr.gokey, pr.std_items, pr.date_of, pr.free, pr.TODAY, pr.T8
OUT = pathlib.Path(__file__).resolve().parent / "notes"
WORDS = ["예약 없이", "예약없이", "자유관람", "자유 관람", "자유롭게", "현장", "사전예약", "사전 예약", "사전신청", "사전 신청", "선착순", "추첨", "예매", "누구나", "상시", "별도 예약"]

def words(texts):
    c = Counter()
    for t in texts:
        t = t or ""
        for w in WORDS:
            if w in t: c[w] += 1
    return dict(c.most_common())

def vals(rows, key, n=15):
    return dict(Counter(((r.get(key) or "(빈칸)").strip()[:60]) for r in rows).most_common(n))

def seoul_culture(k):
    key = k["SEOUL_CULTURE_INFO_API_KEY"]; rows, s = [], 1
    while True:
        d = get(f"http://openapi.seoul.go.kr:8088/{key}/json/culturalEventInfo/{s}/{s+999}/")["culturalEventInfo"]
        rows += d.get("row", [])
        if s + 999 >= d["list_total_count"]: break
        s += 1000
    live = [x for x in rows if x.get("IS_FREE") == "무료" and (date_of(x.get("END_DATE")) or TODAY) >= TODAY]
    return {"오늘 이후 무료": len(live), "칸": sorted(rows[0].keys()), "TICKET 값": vals(live, "TICKET"),
            "USE_FEE 값": vals(live, "USE_FEE", 8), "USE_TRGT 값": vals(live, "USE_TRGT", 8),
            "ETC_DESC 낱말": words(x.get("ETC_DESC") for x in live), "PROGRAM 낱말": words(x.get("PROGRAM") for x in live),
            "ETC_DESC 빈칸 아님": sum(bool((x.get("ETC_DESC") or "").strip()) for x in live),
            "예시(TICKET, ETC_DESC 앞 80자)": [[x.get("TITLE"), x.get("TICKET"), (x.get("ETC_DESC") or "")[:80]] for x in live[:12]]}

def nationwide_events(k):
    key = gokey(k, "PUBLIC_EVENTS_API_KEY"); rows, page = [], 1
    while page <= 50:
        items = std_items(get(f"https://api.data.go.kr/openapi/tn_pubr_public_pblprfr_event_info_api?serviceKey={key}&pageNo={page}&numOfRows=1000&type=json"))
        if not items: break
        rows += items; page += 1
    live = [x for x in rows if "무료" in (x.get("chrgeInfo") or "") and (date_of(x.get("eventEndDate")) or dt.date.min) >= TODAY]
    return {"오늘 이후 무료": len(live), "칸": sorted(rows[0].keys()) if rows else [], "advantkInfo(예매정보) 값": vals(live, "advantkInfo"),
            "eventCo 낱말": words(x.get("eventCo") for x in live)}

def lifelong(k):
    key = gokey(k, "PUBLIC_EDUCATION_API_KEY"); rows, page = [], 1
    while page <= 50:
        items = std_items(get(f"https://api.data.go.kr/openapi/tn_pubr_public_lftm_lrn_lctre_api?serviceKey={key}&pageNo={page}&numOfRows=1000&type=json"))
        if not items: break
        rows += items; page += 1
    live = [x for x in rows if free(x.get("lctreCost")) and (date_of(x.get("rceptEndDate") or x.get("edcEndDay")) or dt.date.min) >= TODAY]
    keys = sorted(rows[0].keys())
    out = {"오늘 이후 무료": len(live), "칸": keys}
    for kk in keys:
        if re.search(r"rcept|slctn|Mth", kk): out[f"{kk} 값"] = vals(live, kk)
    return out

def culture_info(k, n=60):
    key = gokey(k, "CULTURE_INFO_API_KEY")
    to = (TODAY + dt.timedelta(days=30)).strftime("%Y%m%d")
    items = get(f"https://apis.data.go.kr/B553457/cultureinfo/period2?serviceKey={key}&from={T8}&to={to}&PageNo=1&numOfrows=1000").get("_xml_items") or []
    fr, keys = [], None
    for x in items[:n]:
        di = (get(f"https://apis.data.go.kr/B553457/cultureinfo/detail2?serviceKey={key}&seq={x.get('seq')}").get("_xml_items") or [{}])[0]
        keys = keys or sorted(di.keys())
        if "무료" in (di.get("price") or ""): fr.append(di)
    return {"상세 본 수": min(n, len(items)), "무료": len(fr), "상세 칸": keys, "price 값": vals(fr, "price"),
            "contents1 낱말": words(x.get("contents1") for x in fr)}

def tour(k, n=60):
    key = gokey(k, "PUBLIC_SIGHTSEEING_API_KEY"); base = "https://apis.data.go.kr/B551011/KorService2"
    d = get(f"{base}/searchFestival2?serviceKey={key}&MobileOS=ETC&MobileApp=yujaem&_type=json&eventStartDate={T8}&numOfRows=1000&pageNo=1")
    items = ((d.get("response", {}).get("body", {}).get("items") or {}) or {}).get("item", [])
    fr, keys = [], None
    for x in items[:n]:
        di = ((get(f"{base}/detailIntro2?serviceKey={key}&MobileOS=ETC&MobileApp=yujaem&_type=json&contentId={x['contentid']}&contentTypeId=15").get("response", {}).get("body", {}).get("items") or {}).get("item") or [{}])[0]
        keys = keys or sorted(di.keys())
        if (di.get("usetimefestival") or "").strip().startswith("무료"): fr.append(di)
    return {"상세 본 수": min(n, len(items)), "무료": len(fr), "상세 칸": keys, "bookingplace 값": vals(fr, "bookingplace"),
            "usetimefestival 값": vals(fr, "usetimefestival", 10)}

if __name__ == "__main__":
    k = pr.env(); res = {"날짜": str(TODAY)}
    for name, fn in [("서울 문화행사", seoul_culture), ("전국공연행사", nationwide_events), ("평생학습", lifelong), ("한눈에보는문화정보", culture_info), ("관광공사 축제", tour)]:
        try: res[name] = fn(k)
        except Exception as e: res[name] = {"오류": pr.hide(repr(e))[:300]}
        print(name, "끝", flush=True)
    OUT.mkdir(exist_ok=True)
    (OUT / f"{TODAY}.json").write_text(pr.hide(json.dumps(res, ensure_ascii=False, indent=1)))
    print("저장")
