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
  title: string;
  seller: string;
  type: ListingType;
  summary: string;
  priceKrw: number;
  setupMinutes: number;
  monthlyCost: string;
  launchScore: string;
  hasDemo: boolean;
  apiKeys: number;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  tags: string[];
  includes: string[];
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
    priceKrw: 29000,
    setupMinutes: 20,
    monthlyCost: "0원~15,000원",
    launchScore: "7/8",
    hasDemo: true,
    apiKeys: 3,
    difficulty: "Beginner",
    tags: ["Next.js", "Supabase", "TossPayments"],
    includes: ["Source ZIP", "README", ".env.example", "Deploy guide"],
    accent: "#0f766e",
  },
  {
    id: "ai-summary-saas",
    title: "AI 문서 요약 SaaS MVP",
    seller: "haeun.builds",
    type: "MVP Pack",
    summary:
      "업로드한 문서를 요약하고 사용량을 제한하는 OpenAI API 기반 SaaS MVP 패키지입니다.",
    priceKrw: 79000,
    setupMinutes: 45,
    monthlyCost: "15,000원~60,000원",
    launchScore: "8/8",
    hasDemo: true,
    apiKeys: 4,
    difficulty: "Intermediate",
    tags: ["Next.js", "OpenAI API", "Auth.js"],
    includes: ["Source ZIP", "Product spec", "Setup guide", "Prompt notes"],
    accent: "#b45309",
  },
  {
    id: "admin-dashboard-kit",
    title: "Supabase 관리자 대시보드 키트",
    seller: "june-stack",
    type: "Code Pack",
    summary:
      "사용자, 결제, 콘텐츠 테이블을 빠르게 운영할 수 있는 CRUD 관리자 페이지 템플릿입니다.",
    priceKrw: 49000,
    setupMinutes: 30,
    monthlyCost: "0원~25,000원",
    launchScore: "6/8",
    hasDemo: false,
    apiKeys: 2,
    difficulty: "Beginner",
    tags: ["Next.js", "Supabase"],
    includes: ["Source ZIP", "README", ".env.example"],
    accent: "#2563eb",
  },
];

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
