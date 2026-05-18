type SellerContactInput = {
  listingTitle: string;
  sellerName: string;
  orderId?: string;
};

export function getSellerContactEmail() {
  return process.env.CODESWAP_SUPPORT_EMAIL || "support@codeswap.local";
}

export function buildSellerContactHref({
  listingTitle,
  sellerName,
  orderId,
}: SellerContactInput) {
  const subject = `[CodeSwap 문의] ${listingTitle}`;
  const bodyLines = [
    "안녕하세요. CodeSwap 판매자 문의를 남깁니다.",
    "",
    `상품: ${listingTitle}`,
    `판매자: ${sellerName}`,
    orderId ? `주문 ID: ${orderId}` : null,
    "",
    "문의 내용:",
  ].filter((line): line is string => line !== null);
  const params = new URLSearchParams({
    subject,
    body: bodyLines.join("\n"),
  });

  return `mailto:${getSellerContactEmail()}?${params.toString()}`;
}
