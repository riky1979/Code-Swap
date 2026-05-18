// Static page routes and HTML assertions grouped by smoke failure context.
export const smokePageCases = [
  {
    name: "marketplace",
    paths: [
      "/",
      "/listings/toss-membership-starter",
      "/?q=Toss&type=CODE_PACK&stack=Next.js&sort=launch",
      "/?page=2&sort=price-low",
      "/?page=999&sort=price-low",
      "/?page=-3",
    ],
    ui: [
      {
        path: "/",
        pagination: [
          ["이전", "/", true],
          ["다음", "/?page=2", false],
        ],
      },
      {
        path: "/?page=2&sort=price-low",
        pagination: [
          ["이전", "/?sort=price-low", false],
          ["다음", "/?page=3&sort=price-low", true],
        ],
      },
      {
        path: "/?page=999&sort=price-low",
        includes: ["2 / 2"],
        pagination: [
          ["이전", "/?sort=price-low", false],
          ["다음", "/?page=3&sort=price-low", true],
        ],
      },
      {
        path: "/?page=-3",
        includes: ["1 / 2"],
        pagination: [
          ["이전", "/", true],
          ["다음", "/?page=2", false],
        ],
      },
      {
        path: "/?q=__missing_listing__",
        includes: [
          "총 0개",
          "조건에 맞는 상품이 없습니다",
          "검색어, 유형, 기술 스택 필터를 조정",
        ],
      },
      {
        path: "/listings/toss-membership-starter",
        includes: [
          "구매자 리뷰",
          "4.8/5",
          "검증된 구매",
          "판매자 문의",
          "판매자에게 문의",
          "문의 접수",
          "support@codeswap.local",
        ],
      },
      {
        path: "/?q=Toss&type=CODE_PACK&stack=Next.js&sort=launch",
        includes: [
          "총 ",
          "조건: ",
          "검색: Toss",
          "유형: Code Pack",
          "스택: Next.js",
          "정렬: Launch Pack 높은순",
        ],
        links: [
          ["초기화", "/"],
          ["전체", "/?q=Toss&sort=launch"],
          ["MVP Pack", "/?q=Toss&type=MVP_PACK&sort=launch"],
          ["Supabase", "/?q=Toss&type=CODE_PACK&stack=Supabase&sort=launch"],
        ],
        selects: [
          {
            ariaLabel: "마켓 정렬",
            options: [
              ["recent", "최신순"],
              ["launch", "Launch Pack 높은순"],
              ["price-low", "낮은 가격순"],
              ["price-high", "높은 가격순"],
              ["setup", "빠른 실행순"],
            ],
            selectedValue: "launch",
          },
        ],
      },
    ],
  },
  {
    name: "checkout-and-library",
    paths: [
      "/checkout/toss-membership-starter",
      "/checkout/success?listing=toss-membership-starter&orderId=mock-order",
      "/library",
      "/library?status=DELIVERED",
      "/library?status=DELIVERED&q=Toss&sort=title",
      "/library?status=DELIVERED&q=Toss&sort=title&page=2",
    ],
    ui: [
      {
        path: "/library?q=__missing_library__",
        includes: [
          "총 0개",
          "조건에 맞는 구매 자료가 없습니다",
          "검색어 또는 상태 필터를 조정",
        ],
      },
      {
        path: "/library?status=DELIVERED&q=Toss&sort=title",
        includes: ["조건: ", "상태: 자료 제공", "검색: Toss", "정렬: 상품명순"],
        links: [
          ["초기화", "/library?status=DELIVERED"],
          ["전체", "/library?q=Toss&sort=title"],
          ["환불 요청", "/library?status=REFUND_REQUESTED&q=Toss&sort=title"],
        ],
        selects: [
          {
            ariaLabel: "라이브러리 정렬",
            options: [
              ["recent", "최근 구매순"],
              ["title", "상품명순"],
              ["status", "상태순"],
            ],
            selectedValue: "title",
          },
        ],
      },
    ],
  },
  {
    name: "library-detail-and-seller",
    paths: [
      "/library/toss-membership-starter",
      "/library/toss-membership-starter/review",
      "/library/toss-membership-starter/refund",
      "/forbidden?reason=purchase&next=/library/missing",
      "/seller",
      "/seller/listings/toss-membership-starter",
      "/seller/inquiries",
      "/seller/inquiries?status=OPEN",
      "/seller/inquiries?status=RESOLVED",
      "/seller/sales",
      "/seller/sales?status=REFUND_REQUESTED&q=startup&sort=amount",
      "/seller?page=2",
      "/seller?page=999",
    ],
    ui: [
      {
        path: "/library/toss-membership-starter",
        includes: [
          "리뷰 작성",
          "판매자에게 문의",
          "문의 접수",
          "문의 수신: support@codeswap.local",
        ],
      },
      {
        path: "/library/toss-membership-starter/review",
        includes: [
          "BUYER REVIEW",
          "리뷰 작성",
          "리뷰 내용",
          "검증된 구매",
          "작성 기준",
        ],
      },
      {
        path: "/seller",
        includes: ["내 상품 상세", "판매 내역 보기", "문의 내역 보기"],
        pagination: [
          ["이전", "/seller", true],
          ["다음", "/seller?page=2", false],
        ],
      },
      {
        path: "/seller/inquiries",
        includes: [
          "SELLER INQUIRIES",
          "판매자 문의 내역",
          "미처리",
          "처리 완료",
          "판매자 메모",
          "TossPayments 테스트 계정 범위 확인",
          "메모 저장",
          "구매 전 TossPayments 테스트 계정",
          "toss-membership-starter",
          "buyer@example.com",
          "mock-order-toss-membership-starter",
        ],
        links: [
          ["미처리", "/seller/inquiries?status=OPEN"],
          ["처리 완료", "/seller/inquiries?status=RESOLVED"],
        ],
      },
      {
        path: "/seller/inquiries?status=OPEN",
        includes: [
          "조건: ",
          "처리 상태: 미처리",
          "구매 전 TossPayments 테스트 계정",
        ],
        links: [["전체", "/seller/inquiries"]],
      },
      {
        path: "/seller/inquiries?status=RESOLVED",
        includes: [
          "총 0개",
          "처리 상태: 처리 완료",
          "조건에 맞는 판매자 문의가 없습니다",
        ],
      },
      {
        path: "/seller/listings/toss-membership-starter",
        includes: [
          "SELLER LISTING DETAIL",
          "상품 상세 미리보기",
          "보완 필요 항목",
          "판매 내역 요약",
          "최근 구매자 문의",
          "support@codeswap.local",
          "공개 페이지 보기",
        ],
      },
      {
        path: "/seller/sales?status=REFUND_REQUESTED&q=startup&sort=amount",
        includes: [
          "SELLER SALES",
          "판매 내역",
          "조건: ",
          "상태: 환불 요청",
          "검색: startup",
          "정렬: 금액 높은순",
          "mock-sale-002",
        ],
        selects: [
          {
            ariaLabel: "판매 내역 정렬",
            options: [
              ["recent", "최근 판매순"],
              ["amount", "금액 높은순"],
              ["status", "상태순"],
            ],
            selectedValue: "amount",
          },
        ],
      },
      {
        path: "/seller?page=2",
        includes: ["총 ", "페이지"],
        pagination: [
          ["이전", "/seller", false],
          ["다음", "/seller?page=3", true],
        ],
      },
      {
        path: "/seller?page=999",
        includes: ["2 / 2"],
        pagination: [
          ["이전", "/seller", false],
          ["다음", "/seller?page=3", true],
        ],
      },
    ],
  },
  {
    name: "admin-review-pages",
    paths: [
      "/sell?listingId=admin-dashboard-kit",
      "/admin",
      "/admin/reviews",
      "/admin/reviews?page=2",
    ],
    ui: [
      {
        path: "/admin/reviews?page=2",
        includes: ["총 ", "페이지"],
      },
      {
        path: "/admin/reviews",
        includes: ["구매자 리뷰 관리", "리뷰 숨김", "검증된 구매", "공개"],
      },
    ],
  },
  {
    name: "admin-refunds",
    paths: [
      "/admin/refunds",
      "/admin/refunds?status=REQUESTED",
      "/admin/refunds?status=REQUESTED&q=buyer&sort=amount",
      "/admin/refunds?status=REQUESTED&q=buyer&sort=amount&page=2",
    ],
    ui: [
      {
        path: "/admin/refunds?q=__missing_refund__",
        includes: [
          "총 0개",
          "조건에 맞는 환불 요청이 없습니다",
          "검색어 또는 상태 필터를 조정",
        ],
      },
      {
        path: "/admin/refunds?status=REQUESTED&q=buyer&sort=amount",
        includes: ["조건: ", "상태: 요청", "검색: buyer", "정렬: 금액 높은순"],
        links: [
          ["초기화", "/admin/refunds?status=REQUESTED"],
          ["전체", "/admin/refunds?q=buyer&sort=amount"],
          ["검토 중", "/admin/refunds?status=REVIEWING&q=buyer&sort=amount"],
        ],
        selects: [
          {
            ariaLabel: "환불 요청 정렬",
            options: [
              ["oldest", "오래된 요청순"],
              ["newest", "최신 요청순"],
              ["amount", "금액 높은순"],
            ],
            selectedValue: "amount",
          },
        ],
      },
    ],
  },
  {
    name: "admin-notifications",
    paths: [
      "/admin/notifications",
      "/admin/notifications?status=FAILED",
      "/admin/notifications?type=SELLER_INQUIRY",
      "/admin/notifications?status=FAILED&page=2",
    ],
    ui: [
      {
        path: "/admin/notifications?status=DEAD",
        includes: ["총 0개", "상태: 중단", "알림 이벤트가 없습니다"],
      },
      {
        path: "/admin/notifications?status=FAILED",
        includes: ["조건: ", "상태: 실패"],
        links: [
          ["전체", "/admin/notifications"],
          ["중단", "/admin/notifications?status=DEAD"],
        ],
      },
      {
        path: "/admin/notifications?type=SELLER_INQUIRY",
        includes: [
          "조건: ",
          "유형: 판매자 문의",
          "SELLER_INQUIRY",
          "Payload",
          "listingId",
          "contactEmail",
          "bu***@example.com",
          "accessToken",
          "••••••",
        ],
        links: [
          ["전체 유형", "/admin/notifications"],
          ["구매 자료", "/admin/notifications?type=ORDER_DELIVERED"],
          ["실패", "/admin/notifications?status=FAILED&type=SELLER_INQUIRY"],
        ],
      },
    ],
  },
];
