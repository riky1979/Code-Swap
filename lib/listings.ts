import {
  BadgeCheck,
  Boxes,
  CreditCard,
  Database,
  KeyRound,
  Rocket,
} from "lucide-react";

export type ListingType = "Code Pack" | "MVP Pack";

export type Listing = {
  id: string;
  databaseId?: string;
  title: string;
  seller: string;
  type: ListingType;
  summary: string;
  description: string;
  descriptionMarkdown: string;
  priceKrw: number;
  setupMinutes: number;
  monthlyCost: string;
  launchScore: string;
  hasDemo: boolean;
  demoUrl?: string;
  apiKeys: number;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  tags: string[];
  includes: string[];
  envVars: {
    name: string;
    purpose: string;
  }[];
  externalServices: string[];
  setupCommands: string[];
  refundPolicy: string;
  licenseSummary: string;
  accent: string;
};

export const filters = {
  types: ["Code Pack", "MVP Pack"],
  stacks: ["Next.js", "Supabase", "TossPayments", "OpenAI API", "Auth.js"],
};

export const listings: Listing[] = [
  {
    id: "toss-membership-starter",
    title: "TossPayments 멤버십 스타터",
    seller: "minho.dev",
    type: "Code Pack",
    summary:
      "API 키만 교체하면 유료 멤버십 결제와 권한 체크를 바로 테스트할 수 있는 Next.js 스타터입니다.",
    description:
      "구독 결제, 결제 완료 콜백, 멤버십 권한 체크를 한 번에 확인할 수 있는 작은 스타터입니다. 구매자는 TossPayments와 Supabase 키를 연결한 뒤 로컬에서 결제 플로우를 바로 테스트할 수 있습니다.",
    descriptionMarkdown: `## 무엇을 만들 수 있나요?

구독 결제, 결제 완료 콜백, 멤버십 권한 체크를 한 번에 확인할 수 있는 작은 스타터입니다.

## 포함된 기능

- TossPayments 결제 위젯 연결
- 결제 승인 API 라우트
- Supabase 기반 멤버십 권한 체크
- 구매 후 접근 가능한 샘플 보호 페이지

## 실행 전 준비

\`\`\`bash
npm install
npm run dev
\`\`\`

> TossPayments와 Supabase 키를 연결하면 로컬에서 결제 플로우를 바로 테스트할 수 있습니다.`,
    priceKrw: 29000,
    setupMinutes: 20,
    monthlyCost: "0원~15,000원",
    launchScore: "7/8",
    hasDemo: true,
    demoUrl: "https://example.com/demo/toss-membership",
    apiKeys: 3,
    difficulty: "Beginner",
    tags: ["Next.js", "Supabase", "TossPayments"],
    includes: ["Source ZIP", "README", ".env.example", "Deploy guide"],
    envVars: [
      {
        name: "TOSS_CLIENT_KEY",
        purpose: "브라우저 결제 위젯 초기화",
      },
      {
        name: "TOSS_SECRET_KEY",
        purpose: "결제 승인 API 호출",
      },
      {
        name: "NEXT_PUBLIC_SUPABASE_URL",
        purpose: "Supabase 프로젝트 연결",
      },
    ],
    externalServices: ["TossPayments", "Supabase"],
    setupCommands: ["npm install", "npm run dev"],
    refundPolicy:
      "문서대로 실행했는데 핵심 결제 플로우가 동작하지 않는 경우, 구매 후 24시간 이내 환불 검토를 요청할 수 있습니다.",
    licenseSummary: "개인/상업적 사용 가능 · 수정 가능 · 재판매 금지",
    accent: "#0f766e",
  },
  {
    id: "ai-summary-saas",
    title: "AI 문서 요약 SaaS MVP",
    seller: "haeun.builds",
    type: "MVP Pack",
    summary:
      "업로드한 문서를 요약하고 사용량을 제한하는 OpenAI API 기반 SaaS MVP 패키지입니다.",
    description:
      "문서 업로드, 요약 요청, 사용량 제한, 결제 전환 가설까지 포함한 MVP 패키지입니다. 코드와 함께 화면 흐름, 프롬프트 메모, 출시 전 체크리스트를 제공합니다.",
    descriptionMarkdown: `## 무엇을 만들 수 있나요?

문서 업로드, 요약 요청, 사용량 제한, 결제 전환 가설까지 포함한 SaaS MVP를 빠르게 검증할 수 있습니다.

## 포함된 기능

- 파일 업로드 화면과 요청 상태 처리
- OpenAI API 요약 요청 예시
- 사용자별 사용량 제한 흐름
- 출시 전 점검 체크리스트와 프롬프트 메모

## 구매 후 진행 순서

1. 환경 변수를 연결합니다.
2. 로컬 DB를 준비합니다.
3. 샘플 문서로 요약 응답을 확인합니다.`,
    priceKrw: 79000,
    setupMinutes: 45,
    monthlyCost: "15,000원~60,000원",
    launchScore: "8/8",
    hasDemo: true,
    demoUrl: "https://example.com/demo/ai-summary",
    apiKeys: 4,
    difficulty: "Intermediate",
    tags: ["Next.js", "OpenAI API", "Auth.js"],
    includes: ["Source ZIP", "Product spec", "Setup guide", "Prompt notes"],
    envVars: [
      {
        name: "OPENAI_API_KEY",
        purpose: "요약 생성 요청",
      },
      {
        name: "AUTH_SECRET",
        purpose: "세션 서명",
      },
      {
        name: "DATABASE_URL",
        purpose: "사용량과 문서 메타데이터 저장",
      },
      {
        name: "STORAGE_BUCKET",
        purpose: "업로드 문서 저장소 연결",
      },
    ],
    externalServices: ["OpenAI API", "PostgreSQL", "Object Storage"],
    setupCommands: ["npm install", "npm run db:push", "npm run dev"],
    refundPolicy:
      "문서대로 설정했는데 문서 업로드와 요약 생성의 핵심 흐름이 동작하지 않는 경우, 구매 후 24시간 이내 환불 검토를 요청할 수 있습니다.",
    licenseSummary: "개인/상업적 사용 가능 · 수정 가능 · 재판매 금지",
    accent: "#b45309",
  },
  {
    id: "admin-dashboard-kit",
    title: "Supabase 관리자 대시보드 키트",
    seller: "june-stack",
    type: "Code Pack",
    summary:
      "사용자, 결제, 콘텐츠 테이블을 빠르게 운영할 수 있는 CRUD 관리자 페이지 템플릿입니다.",
    description:
      "Supabase 테이블을 기준으로 사용자와 콘텐츠를 관리하는 운영자 대시보드 템플릿입니다. 기본 CRUD, 필터, 상태 변경 패턴을 포함해 반복적인 관리자 페이지 작업을 줄입니다.",
    descriptionMarkdown: `## 무엇을 만들 수 있나요?

Supabase 테이블을 기준으로 사용자와 콘텐츠를 관리하는 운영자 대시보드 템플릿입니다.

## 포함된 기능

- 목록, 상세, 수정 패턴
- 상태 변경 액션
- 기본 필터와 검색 UI
- 관리자 API 호출 예시

## 이런 사람에게 적합합니다

반복적인 관리자 페이지 작업을 줄이고, 제품별 도메인 로직에만 집중하려는 개발자에게 적합합니다.`,
    priceKrw: 49000,
    setupMinutes: 30,
    monthlyCost: "0원~25,000원",
    launchScore: "6/8",
    hasDemo: false,
    apiKeys: 2,
    difficulty: "Beginner",
    tags: ["Next.js", "Supabase"],
    includes: ["Source ZIP", "README", ".env.example"],
    envVars: [
      {
        name: "NEXT_PUBLIC_SUPABASE_URL",
        purpose: "Supabase 프로젝트 연결",
      },
      {
        name: "SUPABASE_SERVICE_ROLE_KEY",
        purpose: "관리자 작업 API 호출",
      },
    ],
    externalServices: ["Supabase"],
    setupCommands: ["npm install", "npm run dev"],
    refundPolicy:
      "문서대로 실행했는데 관리자 목록 조회와 기본 수정 흐름이 동작하지 않는 경우, 구매 후 24시간 이내 환불 검토를 요청할 수 있습니다.",
    licenseSummary: "개인/상업적 사용 가능 · 수정 가능 · 재판매 금지",
    accent: "#2563eb",
  },
];

export function getListingById(id: string) {
  return listings.find((listing) => listing.id === id);
}

export const statCards = [
  {
    label: "ACTIVE LISTINGS",
    value: "128",
    icon: Boxes,
  },
  {
    label: "AVG SETUP",
    value: "31분",
    icon: Rocket,
  },
  {
    label: "DEMO READY",
    value: "72%",
    icon: BadgeCheck,
  },
  {
    label: "PAYMENT READY",
    value: "MVP",
    icon: CreditCard,
  },
];

export const decisionSignals = [
  {
    label: "환경 변수",
    value: "이름과 용도만 구매 전 공개",
    icon: KeyRound,
  },
  {
    label: "데이터 모델",
    value: "Listing, Asset, Order 중심",
    icon: Database,
  },
];
