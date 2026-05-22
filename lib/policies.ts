import {
  STANDARD_LICENSE_SUMMARY,
  STANDARD_REFUND_SUMMARY,
} from "@/lib/policy-copy";

export type PolicySection = {
  title: string;
  items: string[];
};

export type PolicyDocument = {
  slug: string;
  title: string;
  eyebrow: string;
  description: string;
  updatedAt: string;
  sections: PolicySection[];
};

export const policies = {
  terms: {
    slug: "terms",
    title: "서비스 이용약관",
    eyebrow: "Terms",
    description:
      "CodeSwap 유료 베타에서 구매자와 판매자가 지켜야 하는 기본 이용 조건입니다.",
    updatedAt: "2026-05-22",
    sections: [
      {
        title: "서비스 범위",
        items: [
          "CodeSwap v1은 한국 시장과 KRW 결제를 우선하는 유료 베타입니다.",
          "v1에서 지원하는 상품은 Code Pack과 MVP Pack이며, Side Project 양도와 Product Spec 독립 판매는 지원하지 않습니다.",
          "판매 상품은 운영자 검토 후 ACTIVE 상태가 되어야 공개됩니다.",
        ],
      },
      {
        title: "구매자 책임",
        items: [
          "구매자는 상품 상세의 기술 스택, 환경 변수, 외부 API, 예상 유지비, 환불 요약을 확인한 뒤 결제해야 합니다.",
          "구매 자료의 원본 또는 수정본을 템플릿, 스타터, ZIP, 문서 형태로 재판매할 수 없습니다.",
          "외부 API, 유료 SaaS, 배포 환경 준비가 필요한 경우 구매자가 해당 계정과 비용을 준비해야 합니다.",
        ],
      },
      {
        title: "판매자 책임",
        items: [
          "판매자는 판매 자료를 판매할 권리가 있어야 하며, 외부 오픈소스와 제3자 자산 조건을 구매자에게 알려야 합니다.",
          "판매자는 README, Setup Guide, .env.example, 환경 변수 목록 등 Launch Pack 자료를 정확하게 제공해야 합니다.",
          "판매자는 구매자 문의에 영업일 기준 2일 이내 응답하는 것을 권장합니다.",
        ],
      },
      {
        title: "운영자 조치",
        items: [
          "CodeSwap은 상품 설명과 제공 자료가 크게 다르거나 권리 문제가 의심되는 상품을 보완 요청, 보관 처리, 노출 제한할 수 있습니다.",
          "반복 미응답, 반복 환불, 권리 문제 발생 판매자는 신규 상품 승인 보류 또는 판매 일시 중지 대상이 될 수 있습니다.",
        ],
      },
    ],
  },
  privacy: {
    slug: "privacy",
    title: "개인정보 처리방침",
    eyebrow: "Privacy",
    description:
      "유료 베타 운영에 필요한 최소한의 계정, 주문, 문의, 환불 정보를 다루는 기준입니다.",
    updatedAt: "2026-05-22",
    sections: [
      {
        title: "수집 정보",
        items: [
          "GitHub 로그인으로 제공되는 이메일, 표시 이름, GitHub 사용자명, 프로필 이미지를 계정 식별에 사용합니다.",
          "주문, 결제 상태, 구매 자료 접근 기록, 리뷰, 판매자 문의, 환불 요청 정보를 서비스 운영에 사용합니다.",
          "환불 증빙 파일은 환불 검토 목적으로만 수집하며, 공개 상품 자료로 노출하지 않습니다.",
        ],
      },
      {
        title: "이용 목적",
        items: [
          "구매 자료 접근 권한 부여, 판매자 문의 전달, 환불 검토, 운영자 검토, 알림 발송에 사용합니다.",
          "출시 후 4주 KPI는 개인을 식별하지 않는 운영 지표 중심으로 집계합니다.",
        ],
      },
      {
        title: "보존과 파기",
        items: [
          "주문, 결제, 정산 기록은 법정 보존 의무와 분쟁 대응 필요 기간에 맞춰 보관합니다.",
          "환불 증빙 파일은 처리 완료 후 180일 보관 후 삭제 후보로 관리합니다.",
          "탈퇴 회원 정보는 결제, 정산, 분쟁에 필요한 최소 정보만 보존합니다.",
        ],
      },
    ],
  },
  refund: {
    slug: "refund-policy",
    title: "환불 정책",
    eyebrow: "Refund",
    description: STANDARD_REFUND_SUMMARY,
    updatedAt: "2026-05-22",
    sections: [
      {
        title: "기본 환불 검토",
        items: [
          "문서대로 실행했는데 핵심 기능이 동작하지 않는 경우, 구매 후 24시간 이내 환불 검토를 요청할 수 있습니다.",
          "환불 요청 시 실행 로그, 오류 화면, 시도한 명령어, 환경 준비 상태를 함께 제출하면 검토가 빨라집니다.",
        ],
      },
      {
        title: "24시간 이후 검토 가능한 사유",
        items: [
          "상품 설명과 실제 제공 자료가 명백히 다른 경우",
          "필수 다운로드 파일이 누락된 경우",
          "결제 후 구매 자료 접근 권한이 정상적으로 열리지 않은 경우",
          "판매 권리나 외부 라이선스 문제가 확인되는 경우",
        ],
      },
      {
        title: "환불 제한",
        items: [
          "구매자의 로컬 환경 문제만으로 재현되는 오류는 환불이 제한될 수 있습니다.",
          "문서에 명시된 외부 API, 유료 서비스, 환경 변수를 준비하지 않은 경우 환불이 제한될 수 있습니다.",
          "구매자가 코드를 수정한 뒤 발생한 오류나 상품 설명에 없는 기능 기대는 환불 대상이 아닐 수 있습니다.",
        ],
      },
    ],
  },
  license: {
    slug: "license",
    title: "CodeSwap Standard License v1",
    eyebrow: "License",
    description: STANDARD_LICENSE_SUMMARY,
    updatedAt: "2026-05-22",
    sections: [
      {
        title: "허용되는 사용",
        items: [
          "개인 프로젝트, 상업 프로젝트, 회사 또는 팀 내부 프로젝트에 사용할 수 있습니다.",
          "외주, 프리랜스, 용역, 컨설팅 형태의 클라이언트 납품 프로젝트에 사용할 수 있습니다.",
          "구매 자료를 수정해 서비스에 반영하고, 배포 환경과 외부 API 키를 교체할 수 있습니다.",
        ],
      },
      {
        title: "금지되는 사용",
        items: [
          "구매 자료 원본 또는 수정본을 템플릿, 스타터, 보일러플레이트, ZIP, 문서 형태로 재판매할 수 없습니다.",
          "구매 자료를 공개 저장소에 원본 그대로 올리거나 다수에게 무료/유료 다운로드로 배포할 수 없습니다.",
          "판매자의 상품 설명, 스크린샷, 데모, 문서를 자기 상품처럼 재등록할 수 없습니다.",
        ],
      },
      {
        title: "외부 라이선스",
        items: [
          "구매 자료에 포함된 오픈소스, 이미지, 폰트, 아이콘, API SDK는 각 원 라이선스를 따릅니다.",
          "판매자는 외부 자산 사용 조건을 구매자에게 알려야 하며, 구매자는 해당 조건을 준수해야 합니다.",
        ],
      },
    ],
  },
  sellerTerms: {
    slug: "seller-terms",
    title: "판매자 이용 조건",
    eyebrow: "Seller Terms",
    description:
      "판매자는 신청 폼 승인 후 상품을 등록하며, Launch Pack 품질과 구매자 문의 응답 책임을 가집니다.",
    updatedAt: "2026-05-22",
    sections: [
      {
        title: "판매자 신청",
        items: [
          "v1 판매자는 외부 신청 폼을 제출하고 운영자 승인 후 상품을 등록합니다.",
          "운영자는 실행 가능성, Launch Pack 준비도, 권리/라이선스 명확성, 초기 카테고리 적합성, 문의 응답 가능성을 기준으로 승인합니다.",
        ],
      },
      {
        title: "상품 품질",
        items: [
          "판매자는 ZIP, README, Setup Guide, .env.example, 환경 변수 목록을 준비해야 합니다.",
          "상품 설명은 실제 제공 자료와 일치해야 하며, secret 값이나 private key를 포함하면 안 됩니다.",
        ],
      },
      {
        title: "정산",
        items: [
          "v1 정산은 월 2회 수동 정산과 D+7 보류 기준으로 운영합니다.",
          "열린 환불 요청이 있는 주문은 정산 대상에서 제외됩니다.",
          "정산 전 실명, 계좌, 세무 처리 정보 확인이 필요합니다.",
        ],
      },
    ],
  },
  support: {
    slug: "support",
    title: "고객지원",
    eyebrow: "Support",
    description:
      "구매 자료 접근, 결제, 환불, 판매자 문의, 보안 신고를 위한 지원 안내입니다.",
    updatedAt: "2026-05-22",
    sections: [
      {
        title: "문의 유형",
        items: [
          "상품 사용 문의는 상품 상세 또는 구매 자료 상세의 판매자 문의로 접수합니다.",
          "결제 완료 후 자료 접근이 열리지 않는 경우 주문 ID와 함께 지원 이메일로 문의합니다.",
          "환불 요청은 구매 자료 상세의 환불 요청 화면에서 접수합니다.",
        ],
      },
      {
        title: "응답 기준",
        items: [
          "운영자는 구매자 문의와 환불 요청을 영업일 기준 순차 확인합니다.",
          "판매자는 구매자 문의에 영업일 기준 2일 이내 응답하는 것을 권장합니다.",
        ],
      },
      {
        title: "보안 신고",
        items: [
          "API key, password, private token, 악성 코드, 권한 우회 문제가 의심되면 보안 신고 경로로 알려주세요.",
          "환불 증빙이나 구매 자료에는 실제 secret 값을 포함하지 마세요.",
        ],
      },
    ],
  },
} satisfies Record<string, PolicyDocument>;
