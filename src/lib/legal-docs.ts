// 이용약관·개인정보 처리방침 원본은 docs/legal/ 두 파일 하나뿐이다. 화면과 동의 기록이 같은 글을 읽는다
import privacySource from "../../docs/legal/privacy.md";
import termsSource from "../../docs/legal/terms.md";
import { parseLegalDoc } from "./legal-doc";

export const TERMS = parseLegalDoc(termsSource, "terms");
export const PRIVACY = parseLegalDoc(privacySource, "privacy");

/** 동의 기록에 남기는 약관 판: 약관 부칙의 시행일 */
export const TERMS_VERSION = TERMS.effective?.iso ?? "";
