// 상세 주소 /items/<id>에서 id를 꺼낸다. proxy.ts가 화면을 그리기 전에 없는 항목을 404로 답할 때 쓴다
import { isUuid } from "./saved";

/** 상세 주소가 아니면 null, uuid가 아니면 ""(DB에 묻지 않고 없는 항목), uuid면 그 id */
export function itemIdFromPath(pathname: string): string | null {
  const id = pathname.match(/^\/items\/([^/]+)\/?$/)?.[1];
  if (id === undefined) return null;
  return isUuid(id) ? id : "";
}
