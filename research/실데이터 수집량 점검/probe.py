"""출처별 실제 응답을 받아 '오늘 이후 무료 항목' 수를 분야·시·도별로 센다.

조사용 스크립트다(서비스 코드 아님). 키는 저장소 루트 .env.local에서 읽고, 출력·파일에 키를 쓰지 않는다.
실행: python3 "research/실데이터 수집량 점검/probe.py"  → 같은 폴더 notes/<날짜>.json
키가 없는 출처는 건너뛴다. 서울 열린데이터는 키가 없으면 sample 키(5건)로만 확인한다.
"""
import datetime as dt
import json
import pathlib
import re
import sys
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from collections import Counter

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = pathlib.Path(__file__).resolve().parent / "notes"
TODAY = dt.date.today()
T8 = TODAY.strftime("%Y%m%d")
SIDO = ["서울", "부산", "대구", "인천", "광주", "대전", "울산", "세종", "경기", "강원",
        "충북", "충남", "전북", "전남", "경북", "경남", "제주"]
SIDO_LONG = {"충청북": "충북", "충청남": "충남", "전라북": "전북", "전북특별": "전북", "전라남": "전남",
             "경상북": "경북", "경상남": "경남", "강원특별": "강원"}
SECRETS = []


def env():
    vals = {}
    f = ROOT / ".env.local"
    if f.exists():
        for line in f.read_text().splitlines():
            m = re.match(r"\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$", line)
            if m and m.group(2).strip().strip('"\''):
                vals[m.group(1)] = m.group(2).strip().strip('"\'')
    SECRETS.extend(v for v in vals.values() if len(v) > 6)
    return vals


def hide(text):
    text = str(text)
    for s in SECRETS:
        text = text.replace(s, "***").replace(urllib.parse.quote(s, safe=""), "***")
    return text


def get(url, timeout=30):
    req = urllib.request.Request(url, headers={"User-Agent": "yujaem-probe"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        body = r.read().decode("utf-8", "replace")
    body = body.strip()
    if body.startswith("{") or body.startswith("["):
        return json.loads(body)
    root = ET.fromstring(body)
    items = [{c.tag: (c.text or "").strip() for c in it} for it in root.iter("item")]
    total = root.findtext(".//totalCount")
    return {"_xml_items": items, "_xml_total": total, "_xml_msg": root.findtext(".//resultMsg") or root.findtext(".//returnAuthMsg")}


def dkey(k):
    return k if "%" in k else urllib.parse.quote(k, safe="")


def std_items(d):
    """표준데이터 응답: {header, body:{items:{item:[...]}}} 또는 response로 한 번 더 감싼 것."""
    if "_xml_items" in d:
        return d["_xml_items"]
    items = ((d.get("response") or d).get("body") or {}).get("items") or []
    if isinstance(items, dict):
        items = items.get("item") or []
    return [items] if isinstance(items, dict) else items


def gokey(k, name):
    """공공데이터포털 키. 서비스별 이름이 없으면 DATA_GO_KR_KEY."""
    return dkey(k.get(name) or k["DATA_GO_KR_KEY"])


def sido_of(text):
    t = (text or "").strip()
    for long, short in SIDO_LONG.items():
        if t.startswith(long):
            return short
    for s in SIDO:
        if t.startswith(s):
            return s
    return "알 수 없음"


def date_of(text):
    m = re.search(r"(\d{4})[-.]?(\d{2})[-.]?(\d{2})", text or "")
    return dt.date(int(m[1]), int(m[2]), int(m[3])) if m else None


def free(text):
    t = (text or "").replace(" ", "")
    return t in ("0", "0원", "무료") or t.startswith("무료")


def summary(rows):
    """rows: dicts with cat, sido, free, photo, ok(오늘 이후)."""
    live = [r for r in rows if r["ok"]]
    fr = [r for r in live if r["free"]]
    return {
        "받은 건수": len(rows), "오늘 이후": len(live), "오늘 이후 무료": len(fr),
        "무료 중 사진 있음": sum(1 for r in fr if r["photo"]),
        "무료 분야별": dict(Counter(r["cat"] for r in fr).most_common()),
        "무료 시·도별": dict(Counter(r["sido"] for r in fr).most_common()),
    }


# ---- 출처별 -------------------------------------------------------------
def seoul_culture(k):
    key = k.get("SEOUL_CULTURE_INFO_API_KEY") or k.get("SEOUL_OPENAPI_KEY", "sample")
    rows, start = [], 1
    while True:
        end = start + (4 if key == "sample" else 999)
        d = get(f"http://openapi.seoul.go.kr:8088/{key}/json/culturalEventInfo/{start}/{end}/")["culturalEventInfo"]
        for x in d.get("row", []):
            e = date_of(x.get("END_DATE"))
            rows.append({"cat": x.get("CODENAME"), "sido": "서울", "gu": x.get("GUNAME"), "free": x.get("IS_FREE") == "무료",
                         "photo": bool(x.get("MAIN_IMG")), "ok": bool(e and e >= TODAY)})
        if key == "sample" or end >= d["list_total_count"]:
            break
        start = end + 1
    s = summary(rows)
    s["무료 구별"] = dict(Counter(r["gu"] for r in rows if r["ok"] and r["free"]).most_common())
    return s


def seoul_reservation(k):
    key = k.get("SEOUL_OPENAPI_KEY", "sample")
    out = {}
    names = {"ListPublicReservationCulture": "SEOUL_CULTURE_BOOKING_API_KEY", "ListPublicReservationEducation": "SEOUL_EDUCATION_BOOKING_API_KEY",
             "ListPublicReservationSport": "SEOUL_SPORT_BOOKING_API_KEY"}
    for svc, name in names.items():
        key = k.get(name) or k.get("SEOUL_OPENAPI_KEY", "sample")
        rows, start = [], 1
        while True:
            end = start + (4 if key == "sample" else 999)
            d = get(f"http://openapi.seoul.go.kr:8088/{key}/json/{svc}/{start}/{end}/")[svc]
            for x in d.get("row", []):
                rows.append({"cat": x.get("MINCLASSNM"), "sido": "서울", "free": x.get("PAYATNM") == "무료",
                             "photo": bool(x.get("IMGURL")), "ok": x.get("SVCSTATNM") != "접수종료"})
            if key == "sample" or end >= d["list_total_count"]:
                break
            start = end + 1
        out[svc] = summary(rows)
    return out


def nationwide_events(k):
    key = gokey(k, "PUBLIC_EVENTS_API_KEY")
    rows, page = [], 1
    while page <= 200:
        d = get(f"https://api.data.go.kr/openapi/tn_pubr_public_pblprfr_event_info_api?serviceKey={key}&pageNo={page}&numOfRows=1000&type=json")
        items = std_items(d)
        if not items:
            break
        for x in items:
            e = date_of(x.get("eventEndDate"))
            rows.append({"cat": "공연·행사", "sido": sido_of(x.get("rdnmadr") or x.get("lnmadr")), "free": "무료" in (x.get("chrgeInfo") or ""),
                         "photo": False, "ok": bool(e and e >= TODAY)})
        page += 1
    return summary(rows)


def lifelong(k):
    key = gokey(k, "PUBLIC_EDUCATION_API_KEY")
    rows, page, first = [], 1, None
    while page <= 200:
        d = get(f"https://api.data.go.kr/openapi/tn_pubr_public_lftm_lrn_lctre_api?serviceKey={key}&pageNo={page}&numOfRows=1000&type=json")
        items = std_items(d)
        if not items:
            break
        first = first or sorted(items[0].keys())
        for x in items:
            end = date_of(x.get("rceptEndDate") or x.get("edcEndDay") or x.get("edcEndDate"))
            rows.append({"cat": x.get("edcMthType") or "교육", "sido": sido_of(x.get("edcRdnmadr") or x.get("rdnmadr")),
                         "free": free(x.get("lctreCost")), "photo": False, "ok": bool(end and end >= TODAY)})
        page += 1
    s = summary(rows)
    s["필드"] = first
    return s


def festival_std(k):
    key = gokey(k, "PUBLIC_FESTIVAL_API_KEY")
    rows, page = [], 1
    while page <= 200:
        d = get(f"https://api.data.go.kr/openapi/tn_pubr_public_cltur_fstvl_api?serviceKey={key}&pageNo={page}&numOfRows=1000&type=json")
        items = std_items(d)
        if not items:
            break
        for x in items:
            e = date_of(x.get("fstvlEndDate"))
            rows.append({"cat": "축제", "sido": sido_of(x.get("rdnmadr") or x.get("lnmadr")), "free": True, "photo": False,
                         "ok": bool(e and e >= TODAY)})
        page += 1
    s = summary(rows)
    s["주의"] = "요금 필드가 없어 무료 여부는 모름(무료로 센 것 아님)"
    return s


def culture_info(k, details=80):
    key = gokey(k, "CULTURE_INFO_API_KEY")
    to = (TODAY + dt.timedelta(days=30)).strftime("%Y%m%d")
    d = get(f"https://apis.data.go.kr/B553457/cultureinfo/period2?serviceKey={key}&from={T8}&to={to}&PageNo=1&numOfrows=1000")
    items = d.get("_xml_items") or []
    rows = []
    for i, x in enumerate(items):
        f = None
        if i < details:
            det = get(f"https://apis.data.go.kr/B553457/cultureinfo/detail2?serviceKey={key}&seq={x.get('seq')}")
            di = (det.get("_xml_items") or [{}])[0]
            f = "무료" in (di.get("price") or "")
        rows.append({"cat": x.get("realmName"), "sido": sido_of(x.get("area")), "free": bool(f), "photo": bool(x.get("thumbnail")),
                     "ok": True, "checked": f is not None})
    checked = [r for r in rows if r["checked"]]
    return {"30일 안 목록": len(items), "전체 건수": d.get("_xml_total"), "상세 확인": len(checked),
            "상세 확인 중 무료": sum(r["free"] for r in checked),
            "분야별(목록)": dict(Counter(r["cat"] for r in rows).most_common()),
            "시·도별(목록)": dict(Counter(r["sido"] for r in rows).most_common()), "응답 메시지": d.get("_xml_msg")}


def tour_festival(k, details=60):
    key = gokey(k, "PUBLIC_SIGHTSEEING_API_KEY")
    base = "https://apis.data.go.kr/B551011/KorService2"
    d = get(f"{base}/searchFestival2?serviceKey={key}&MobileOS=ETC&MobileApp=yujaem&_type=json&eventStartDate={T8}&numOfRows=1000&pageNo=1")
    body = d.get("response", {}).get("body", {})
    items = (body.get("items") or {}).get("item", []) if isinstance(body.get("items"), dict) else []
    rows = []
    for i, x in enumerate(items):
        f = None
        if i < details:
            det = get(f"{base}/detailIntro2?serviceKey={key}&MobileOS=ETC&MobileApp=yujaem&_type=json&contentId={x['contentid']}&contentTypeId=15")
            di = ((det.get("response", {}).get("body", {}).get("items") or {}).get("item") or [{}])[0]
            f = "무료" in (di.get("usetimefestival") or "")
        rows.append({"sido": sido_of(x.get("addr1")), "free": bool(f), "photo": bool(x.get("firstimage")), "checked": f is not None})
    checked = [r for r in rows if r["checked"]]
    return {"오늘 이후 시작·진행 축제": len(items), "사진 있음": sum(r["photo"] for r in rows), "상세 확인": len(checked),
            "상세 확인 중 무료": sum(r["free"] for r in checked), "시·도별": dict(Counter(r["sido"] for r in rows).most_common())}


def kmooc(k):
    key = gokey(k, "PUBLIC_K_MOCK_API_KEY")
    items, page = [], 1
    while page <= 30:
        d = get(f"https://apis.data.go.kr/B552881/kmooc_v2_0/courseList_v2_0?ServiceKey={key}&Page={page}&Size=1000")
        got = d.get("items") or []
        if not got:
            break
        items += got
        page += 1
    now = dt.datetime.now().timestamp()
    def opened(x):  # enrollment_*는 유닉스 초
        try:
            return float(x["enrollment_start"]) <= now <= float(x["enrollment_end"])
        except (KeyError, TypeError, ValueError):
            return False
    live = [x for x in items if opened(x)]
    return {"받은 강좌": len(items), "지금 수강신청 가능": len(live), "그중 public_yn=Y": sum(x.get("public_yn") == "Y" for x in live),
            "그중 청강(is_auditor=Y)": sum(x.get("is_auditor") == "Y" for x in live), "사진 있음": sum(bool(x.get("course_image")) for x in live)}


def library(k):
    key = k["LIBRARY_API_KEY"]
    start = (TODAY - dt.timedelta(days=30)).isoformat()
    d = get(f"http://data4library.kr/api/loanItemSrch?authKey={key}&startDt={start}&endDt={TODAY.isoformat()}&pageSize=10&format=json")
    docs = d.get("response", {}).get("docs", [])
    return {"인기대출 받은 권수": len(docs), "표지 URL 있음": sum(1 for x in docs if x.get("doc", {}).get("bookImageURL")),
            "예시 제목": [x.get("doc", {}).get("bookname") for x in docs[:3]], "오류": d.get("response", {}).get("error")}


PROBES = [
    ("서울 문화행사", seoul_culture, None),
    ("서울 공공서비스예약", seoul_reservation, None),
    ("전국공연행사표준데이터", nationwide_events, "PUBLIC_EVENTS_API_KEY"),
    ("전국평생학습강좌표준데이터", lifelong, "PUBLIC_EDUCATION_API_KEY"),
    ("전국문화축제표준데이터", festival_std, "PUBLIC_FESTIVAL_API_KEY"),
    ("한눈에보는문화정보", culture_info, "CULTURE_INFO_API_KEY"),
    ("TourAPI 축제", tour_festival, "PUBLIC_SIGHTSEEING_API_KEY"),
    ("K-MOOC", kmooc, "PUBLIC_K_MOCK_API_KEY"),
    ("도서관 정보나루", library, "LIBRARY_API_KEY"),
]


def main():
    k = env()
    only = set(sys.argv[1:])
    result = {"날짜": TODAY.isoformat()}
    for name, fn, need in PROBES:
        if only and name not in only:
            continue
        if need and need not in k:
            result[name] = f"건너뜀: {need} 없음"
        else:
            try:
                result[name] = fn(k)
            except Exception as e:  # 출처 하나가 실패해도 나머지는 센다
                result[name] = f"실패: {hide(repr(e))[:300]}"
        print(name, "→", hide(json.dumps(result[name], ensure_ascii=False))[:400], flush=True)
    OUT.mkdir(exist_ok=True)
    out = OUT / f"{TODAY.isoformat()}.json"
    if out.exists():  # 같은 날 여러 번 돌리면 출처별로 덮어써 합친다
        result = {**json.loads(out.read_text()), **result}
    out.write_text(hide(json.dumps(result, ensure_ascii=False, indent=1)))
    print("저장:", out.relative_to(ROOT))


if __name__ == "__main__":
    main()
