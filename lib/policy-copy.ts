export const STANDARD_LICENSE_SUMMARY =
  "개인/상업적 사용 가능 · 수정 가능 · 외주/클라이언트 프로젝트 사용 가능 · 재판매 금지";

export const STANDARD_REFUND_SUMMARY =
  "문서대로 실행했는데 핵심 기능이 동작하지 않는 경우, 구매 후 24시간 이내 환불 검토를 요청할 수 있습니다. 상품 설명 불일치, 필수 파일 누락, 자료 접근 장애, 권리 문제는 24시간 이후에도 운영자가 검토할 수 있습니다.";

export const policyLinks = [
  {
    href: "/terms",
    label: "이용약관",
  },
  {
    href: "/privacy",
    label: "개인정보",
  },
  {
    href: "/refund-policy",
    label: "환불 정책",
  },
  {
    href: "/license",
    label: "라이선스",
  },
  {
    href: "/seller-terms",
    label: "판매자 조건",
  },
  {
    href: "/support",
    label: "고객지원",
  },
] as const;

export function getLicenseSummary(_summary?: string | null) {
  return STANDARD_LICENSE_SUMMARY;
}

export function getRefundSummary(_summary?: string | null) {
  return STANDARD_REFUND_SUMMARY;
}
