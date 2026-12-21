// 검색 경로(/feed/more, /search/suggestions)가 주소에서 읽는 값. 바깥 입력이라 목록에 있는 값만 통과시킨다
import { parseCategory } from "../feed-db";
import { pickRegion, type Sido } from "../regions";
import { parseQuery } from "../search";
import { parseDrop } from "./resolve";

export const readSearchRequest = (params: URLSearchParams, sidos: Sido[]) => ({
  category: parseCategory(params.get("category")),
  region: pickRegion(params.get("region"), null, sidos),
  q: parseQuery(params.get("q")),
  drop: parseDrop(params.get("drop")),
});
