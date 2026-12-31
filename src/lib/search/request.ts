// 검색 경로(/feed/more, /search/suggestions)가 주소에서 읽는 값. 바깥 입력이라 목록에 있는 값만 통과시킨다
import { parseCategory } from "../feed-db";
import { NATIONWIDE, parseSearchRegion, type Sido, singleRegion } from "../regions";
import { parseQuery } from "../search";
import { parseDrop } from "./resolve";

export function readSearchRequest(params: URLSearchParams, sidos: Sido[]) {
  const urlRegion = parseSearchRegion(params.get("region"), sidos);
  const region = urlRegion ?? NATIONWIDE;
  return {
    category: parseCategory(params.get("category")),
    region: singleRegion(region),
    searchRegion: region,
    q: parseQuery(params.get("q")),
    drop: parseDrop(params.get("drop"), urlRegion),
  };
}
