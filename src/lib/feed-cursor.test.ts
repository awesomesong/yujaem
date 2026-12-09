// /feed/more 커서는 바깥에서 들어오는 값이다. 형식만 맞고 DB가 받지 못하는 값(없는 날짜, uuid 아닌 id)이
// DB까지 가면 Postgres 오류로 500이 난다. 경계에서 걸러 '커서 없음'과 같게 다룬다.
import { describe, expect, it } from "vitest";
import { decodeCursor } from "./feed";

const ID = "6f1c2a4e-1b2c-4d3e-8f90-123456789abc";
const encode = (raw: string) => Buffer.from(raw).toString("base64url");

describe("decodeCursor 경계 검증", () => {
  it("달력에 없는 날짜는 받지 않는다", () => {
    expect(decodeCursor(encode(`2026-99-99|${ID}`))).toBeNull();
    expect(decodeCursor(encode(`2026-02-30|${ID}`))).toBeNull();
  });

  it("uuid 모양이 아닌 id는 받지 않는다", () => {
    expect(decodeCursor(encode(`2026-12-05|${"-".repeat(36)}`))).toBeNull();
  });

  it("뒤에 다른 조각이 붙은 값은 받지 않는다", () => {
    expect(decodeCursor(encode(`2026-12-05|${ID}|x`))).toBeNull();
  });

  it("윤년 2월 29일처럼 실제 있는 날짜는 받는다", () => {
    expect(decodeCursor(encode(`2028-02-29|${ID}`))).toEqual({ listedOn: "2028-02-29", id: ID });
  });
});
