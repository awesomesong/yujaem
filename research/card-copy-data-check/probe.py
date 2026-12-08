"""카드·상세 줄(날짜·시간·장소·대상·딱지·분야)이 출처의 어느 칸에서 어떤 모양으로 오는지, 오늘 이후 무료 항목의 실제 값을 센다.
조사용. 키는 .env.local에서 읽고 출력에 쓰지 않는다. 실행: python3 "research/card-copy-data-check/probe.py"
"""
import importlib.util, json, pathlib, datetime as dt
from collections import Counter
P = pathlib.Path(__file__).resolve().parents[1] / "실데이터 수집량 점검" / "probe.py"
spec = importlib.util.spec_from_file_location("probe", P); pr = importlib.util.module_from_spec(spec); spec.loader.exec_module(pr)
get, gokey, std_items, date_of, free, TODAY, T8 = pr.get, pr.gokey, pr.std_items, pr.date_of, pr.free, pr.TODAY, pr.T8
OUT = pathlib.Path(__file__).resolve().parent / "notes"

def vals(rows, key, n=12, w=50):
    return dict(Counter(((r.get(key) or "(빈칸)").strip()[:w]) for r in rows).most_common(n))
def has(rows, key): return f"{sum(bool((r.get(key) or '').strip()) for r in rows)}/{len(rows)}"

def seoul_culture(k):
    key = k["SEOUL_CULTURE_INFO_API_KEY"]; rows, s = [], 1
    while True:
        d = get(f"http://openapi.seoul.go.kr:8088/{key}/json/culturalEventInfo/{s}/{s+999}/")["culturalEventInfo"]
        rows += d.get("row", [])
        if s + 999 >= d["list_total_count"]: break
        s += 1000
    live = [x for x in rows if x.get("IS_FREE") == "무료" and (date_of(x.get("END_DATE")) or TODAY) >= TODAY]
    return {"무료 오늘 이후": len(live), "CODENAME": vals(live, "CODENAME", 20), "DATE 예": vals(live, "DATE", 6),
            "PRO_TIME 있음": has(live, "PRO_TIME"), "PRO_TIME 예": vals(live, "PRO_TIME", 10), "GUNAME 있음": has(live, "GUNAME"),
            "PLACE 예": vals(live, "PLACE", 10), "USE_TRGT": vals(live, "USE_TRGT", 6),
            "영화 낱말 제목": [x["TITLE"] for x in live if any(w in x.get("TITLE", "") for w in ["영화", "상영", "시네마"])][:10]}

def lifelong(k):
    key = gokey(k, "PUBLIC_EDUCATION_API_KEY"); rows, page = [], 1
    while page <= 50:
        items = std_items(get(f"https://api.data.go.kr/openapi/tn_pubr_public_lftm_lrn_lctre_api?serviceKey={key}&pageNo={page}&numOfRows=1000&type=json"))
        if not items: break
        rows += items; page += 1
    live = [x for x in rows if free(x.get("lctreCost")) and (date_of(x.get("rceptEndDate") or x.get("edcEndDay")) or dt.date.min) >= TODAY]
    off = [x for x in live if x.get("edcMthType") != "온라인"]
    fcfs = [x for x in live if "선착순" in (x.get("slctnMthType") or "")]
    return {"무료 오늘 이후": len(live), "오프라인·혼합": len(off), "edcStartTime 예": vals(live, "edcStartTime", 8), "operDay 예": vals(live, "operDay", 8),
            "edcPlace 예(오프라인)": vals(off, "edcPlace", 8), "edcRdnmadr 있음(오프라인)": has(off, "edcRdnmadr"),
            "선착순 중 정원 psncpa 있음": has(fcfs, "psncpa"), "psncpa 예": vals(fcfs, "psncpa", 8),
            "edcTrgetType 예": vals(live, "edcTrgetType", 8), "요리 낱말 강좌 수": sum(any(w in x.get("lctreNm", "") for w in ["요리", "쿠킹", "김치", "베이킹", "반찬"]) for x in live),
            "요리 예": [x["lctreNm"] for x in live if any(w in x.get("lctreNm", "") for w in ["요리", "쿠킹", "김치", "베이킹", "반찬"])][:8]}

def reservation(k):
    out = {}
    for svc, name in {"ListPublicReservationCulture": "SEOUL_CULTURE_BOOKING_API_KEY", "ListPublicReservationEducation": "SEOUL_EDUCATION_BOOKING_API_KEY", "ListPublicReservationSport": "SEOUL_SPORT_BOOKING_API_KEY"}.items():
        key = k[name]; rows, s = [], 1
        while True:
            d = get(f"http://openapi.seoul.go.kr:8088/{key}/json/{svc}/{s}/{s+999}/")[svc]
            rows += d.get("row", [])
            if s + 999 >= d["list_total_count"]: break
            s += 1000
        live = [x for x in rows if x.get("PAYATNM") == "무료" and x.get("SVCSTATNM") != "접수종료"]
        out[svc] = {"무료 접수 안 끝남": len(live), "MINCLASSNM": vals(live, "MINCLASSNM", 15), "SVCSTATNM": vals(live, "SVCSTATNM", 6),
                    "PLACENM 예": vals(live, "PLACENM", 6), "AREANM 있음": has(live, "AREANM"), "칸": sorted(rows[0].keys()) if rows else []}
    return out

def kmooc(k):
    key = gokey(k, "PUBLIC_K_MOCK_API_KEY")
    d = get(f"https://apis.data.go.kr/B552881/kmooc_v2_0/courseList_v2_0?ServiceKey={key}&Page=1&Size=50")
    it = d.get("items") or []
    return {"칸": sorted(it[0].keys()) if it else [], "예(이름·기관·수강신청 시작·끝)": [[x.get("name"), x.get("org_name"), x.get("enrollment_start"), x.get("enrollment_end")] for x in it[:5]]}

def culture_info(k):
    key = gokey(k, "CULTURE_INFO_API_KEY"); to = (TODAY + dt.timedelta(days=30)).strftime("%Y%m%d")
    items = get(f"https://apis.data.go.kr/B553457/cultureinfo/period2?serviceKey={key}&from={T8}&to={to}&PageNo=1&numOfrows=1000").get("_xml_items") or []
    return {"realmName": vals(items, "realmName", 15), "sigungu 있음": has(items, "sigungu"), "place 예": vals(items, "place", 6)}

def tour(k):
    key = gokey(k, "PUBLIC_SIGHTSEEING_API_KEY"); base = "https://apis.data.go.kr/B551011/KorService2"
    d = get(f"{base}/searchFestival2?serviceKey={key}&MobileOS=ETC&MobileApp=yujaem&_type=json&eventStartDate={T8}&numOfRows=1000&pageNo=1")
    items = ((d.get("response", {}).get("body", {}).get("items") or {}) or {}).get("item", [])
    det = []
    for x in items[:30]:
        di = ((get(f"{base}/detailIntro2?serviceKey={key}&MobileOS=ETC&MobileApp=yujaem&_type=json&contentId={x['contentid']}&contentTypeId=15").get("response", {}).get("body", {}).get("items") or {}).get("item") or [{}])[0]
        det.append(di)
    return {"축제 수": len(items), "eventplace 예": vals(det, "eventplace", 6), "playtime 예": vals(det, "playtime", 6)}

if __name__ == "__main__":
    k = pr.env(); res = {"날짜": str(TODAY)}
    for n, fn in [("서울 문화행사", seoul_culture), ("평생학습", lifelong), ("서울 공공서비스예약", reservation), ("K-MOOC", kmooc), ("한눈에보는문화정보", culture_info), ("관광공사 축제", tour)]:
        try: res[n] = fn(k)
        except Exception as e: res[n] = {"오류": pr.hide(repr(e))[:300]}
        print(n, "끝", flush=True)
    OUT.mkdir(exist_ok=True); (OUT / f"{TODAY}.json").write_text(pr.hide(json.dumps(res, ensure_ascii=False, indent=1)))
