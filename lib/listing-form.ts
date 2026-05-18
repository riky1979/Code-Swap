import {
  BadgeCheck,
  Boxes,
  Camera,
  CheckSquare,
  Code2,
  FileArchive,
  FileText,
  KeyRound,
  PackagePlus,
  ReceiptText,
  Rocket,
} from "lucide-react";

export const listingFormSteps = [
  "상품 유형",
  "기본 정보",
  "기술 스택",
  "실행 정보",
  "데모/스크린샷",
  "환경 변수",
  "제공 자료",
  "Launch Pack",
  "가격/정책",
  "미리보기",
];

export const listingTypeOptions = [
  {
    label: "Code Pack",
    value: "CODE_PACK",
    description: "재사용 가능한 코드 패키지 또는 보일러플레이트",
    examples: "결제 모듈, 로그인 스타터, 관리자 템플릿",
    icon: Code2,
  },
  {
    label: "MVP Pack",
    value: "MVP_PACK",
    description: "실행 가능한 작은 제품 또는 MVP 패키지",
    examples: "문서 요약 SaaS, 예약 폼, 유료 콘텐츠 스타터",
    icon: PackagePlus,
  },
];

export const recommendedTags = [
  "Next.js",
  "Supabase",
  "PostgreSQL",
  "TossPayments",
  "OpenAI API",
  "Auth.js",
  "Chrome Extension",
  "Docker",
  "NCP",
];

export const launchPackChecks = [
  {
    label: "README 있음",
    hint: "README 또는 동등 문서",
    icon: FileText,
  },
  {
    label: ".env.example 있음",
    hint: "실제 secret 값 없이 변수명만 포함",
    icon: KeyRound,
  },
  {
    label: "실행 명령어 있음",
    hint: "로컬 실행에 필요한 명령어",
    icon: Rocket,
  },
  {
    label: "배포 가이드 있음",
    hint: "Setup Guide 또는 배포 문서",
    icon: BadgeCheck,
  },
  {
    label: "Live Demo 있음",
    hint: "구매 전 동작 확인 링크",
    icon: Boxes,
  },
  {
    label: "스크린샷 있음",
    hint: "Demo가 없을 때 최소 화면 증빙",
    icon: Camera,
  },
  {
    label: "API 목록 있음",
    hint: "외부 서비스와 환경 변수 목록",
    icon: CheckSquare,
  },
  {
    label: "예상 유지 비용 있음",
    hint: "월 비용 최소/최대 범위",
    icon: ReceiptText,
  },
];

export const requiredAssets = [
  {
    label: "소스코드 ZIP",
    assetType: "SOURCE_ZIP",
    accept: ".zip,application/zip",
    visibility: "구매 후 공개",
    icon: FileArchive,
  },
  {
    label: "README",
    assetType: "README",
    accept: ".md,.txt,text/markdown,text/plain",
    visibility: "구매 후 공개",
    icon: FileText,
  },
  {
    label: "Setup Guide",
    assetType: "SETUP_GUIDE",
    accept: ".md,.txt,.pdf,text/markdown,text/plain,application/pdf",
    visibility: "구매 후 공개",
    icon: BadgeCheck,
  },
  {
    label: ".env.example",
    assetType: "ENV_EXAMPLE",
    accept: ".env,.example,.txt,text/plain",
    visibility: "구매 후 공개",
    icon: KeyRound,
  },
];
