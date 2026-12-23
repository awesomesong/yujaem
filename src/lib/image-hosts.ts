// 출처 사진 서버 허용 목록. next.config.ts(images.remotePatterns)와 수집이 함께 쓴다
// https://nextjs.org/docs/app/api-reference/components/image#remotepatterns
// 출처 사진은 <Image unoptimized>로 브라우저가 출처에서 바로 받는다: Vercel 사진 변환 서버는 culture.seoul.go.kr에 연결하지 못한다(2026-12-07 502 ROUTER_EXTERNAL_TARGET_CONNECTION_ERROR)
// 목록에 없는 서버의 사진은 수집할 때도, 저장된 항목을 읽을 때(feed.ts toFeedItem)도 비워 글자 표지로 보인다(출처가 사진 서버를 바꿔도 피드가 깨지지 않게)
export const IMAGE_HOSTS = [
  // 서울문화포털(서울 문화행사)
  { protocol: "https", hostname: "culture.seoul.go.kr", pathname: "/cmmn/file/getImage.do" },
  // 관광공사 축제
  { protocol: "https", hostname: "tong.visitkorea.or.kr", pathname: "/cms/resource/**" },
  { protocol: "http", hostname: "tong.visitkorea.or.kr", pathname: "/cms/resource/**" },
  // 서울 공공서비스예약, '연계' 항목은 우리아이 키움포털(umppa)
  { protocol: "https", hostname: "yeyak.seoul.go.kr", pathname: "/web/common/file/FileDown.do" },
  { protocol: "https", hostname: "umppa.seoul.go.kr", pathname: "/icare/**" },
  // 도서관 정보나루 bookImageURL(알라딘·네이버 책 표지). 이용 허락 확인 전 예외(collection.md 5절 image_url)
  { protocol: "https", hostname: "image.aladin.co.kr", pathname: "/product/**" },
  { protocol: "https", hostname: "bookthumb-phinf.pstatic.net", pathname: "/cover/**" },
  { protocol: "https", hostname: "shopping-phinf.pstatic.net", pathname: "/**" },
] as const;

/** 저장소 안 그림('/design/…')이거나 허용 목록에 맞는 주소. 출처가 사이트 이름 없이 보낸 '/…' 주소는 유잼에 없는 파일이라 뺀다 */
export function isAllowedImage(src: string) {
  if (src.startsWith("/design/")) return true;
  let url: URL;
  try {
    url = new URL(src);
  } catch {
    return false;
  }
  return IMAGE_HOSTS.some(
    (h) =>
      url.protocol === `${h.protocol}:` &&
      url.hostname === h.hostname &&
      (h.pathname.endsWith("/**") ? url.pathname.startsWith(h.pathname.slice(0, -2)) : url.pathname === h.pathname),
  );
}

/** 화면에 쓸 수 있는 사진 주소만 그대로, 나머지는 null(글자 표지). 수집과 저장된 항목 읽기가 함께 쓴다 */
export const allowedImage = (src: string | null) => (src && isAllowedImage(src) ? src : null);
