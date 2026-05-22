import { getAdminLaunchSnapshot } from "@/lib/admin-launch-queries";
import {
  getAdminNotificationEvents,
  getAdminNotificationSummary,
} from "@/lib/admin-notification-queries";
import { getListings } from "@/lib/listing-queries";
import { isProductionDeployment } from "@/lib/runtime-guards";

export type ReleaseReadinessStatus = "PASS" | "WARN" | "MANUAL" | "BLOCKED";

export type ReleaseReadinessCheck = {
  label: string;
  evidence: string;
  status: ReleaseReadinessStatus;
};

export type ReleaseReadinessSection = {
  title: string;
  checks: ReleaseReadinessCheck[];
};

type EnvSource = Record<string, string | undefined>;

export async function getAdminReleaseReadiness(env: EnvSource = process.env) {
  const [listings, launchSnapshot, notifications] = await Promise.all([
    getListings(),
    getAdminLaunchSnapshot(),
    getAdminNotificationEvents(),
  ]);
  const notificationSummary = getAdminNotificationSummary(notifications);
  const paidListings = listings.filter((listing) => listing.priceKrw > 0);
  const sections: ReleaseReadinessSection[] = [
    {
      title: "Go/No-Go 필수 검증",
      checks: [
        manualCheck("npm run check:release", "로컬 또는 CI 실행 기록 필요"),
        manualCheck("Supabase production smoke", "NEXT_PUBLIC_SUPABASE_URL, ANON, SERVICE_ROLE 설정 후 실행"),
        manualCheck("TossPayments 실결제/실패/환불", "운영자 결제 관리자와 API 경로에서 확인"),
      ],
    },
    {
      title: "Production 환경",
      checks: getReleaseEnvChecks(env),
    },
    {
      title: "공급 준비",
      checks: [
        thresholdCheck("ACTIVE 상품", listings.length, 10, "개"),
        thresholdCheck("결제 가능한 유료 상품", paidListings.length, 5, "개"),
        manualCheck("승인 판매자 3명 이상", "외부 신청 폼과 승인 점수표 기준 수동 확인"),
      ],
    },
    {
      title: "운영 큐",
      checks: [
        zeroCheck("열린 환불 요청", launchSnapshot.openRefundCount, "건"),
        zeroCheck("알림 재시도 대상", notificationSummary.dueCount, "건"),
        manualCheck("Runbook 숙지", "운영자가 상품 검토, 환불, 정산, 장애 절차 확인"),
      ],
    },
  ];

  return {
    blockedCount: countStatus(sections, "BLOCKED"),
    manualCount: countStatus(sections, "MANUAL"),
    passCount: countStatus(sections, "PASS"),
    sections,
    warnCount: countStatus(sections, "WARN"),
  };
}

export function getReleaseEnvChecks(env: EnvSource = process.env): ReleaseReadinessCheck[] {
  const productionMarked = isProductionDeployment(env);

  return [
    {
      label: "production 배포 표식",
      evidence: productionMarked
        ? "CODESWAP_DEPLOY_ENV 또는 VERCEL_ENV production"
        : "production 배포 표식 없음",
      status: productionMarked ? "PASS" : "BLOCKED",
    },
    envPresenceCheck("NEXT_PUBLIC_SUPABASE_URL", env),
    envPresenceCheck("NEXT_PUBLIC_SUPABASE_ANON_KEY", env),
    envPresenceCheck("SUPABASE_SERVICE_ROLE_KEY", env),
    envPresenceCheck("NEXT_PUBLIC_TOSS_CLIENT_KEY", env),
    envPresenceCheck("TOSS_SECRET_KEY", env),
    {
      label: "Resend provider",
      evidence: env.CODESWAP_EMAIL_PROVIDER === "resend" ? "resend" : "resend 미설정",
      status: env.CODESWAP_EMAIL_PROVIDER === "resend" ? "PASS" : "BLOCKED",
    },
    envPresenceCheck("RESEND_API_KEY", env),
    envPresenceCheck("CODESWAP_EMAIL_FROM", env),
    supportChannelCheck(env),
  ];
}

function envPresenceCheck(name: string, env: EnvSource): ReleaseReadinessCheck {
  const present = Boolean(env[name]?.trim());

  return {
    label: name,
    evidence: present ? "설정됨" : "누락",
    status: present ? "PASS" : "BLOCKED",
  };
}

function supportChannelCheck(env: EnvSource): ReleaseReadinessCheck {
  const hasApplicationUrl = Boolean(env.CODESWAP_SELLER_APPLICATION_URL?.trim());
  const hasSupportEmail = Boolean(env.CODESWAP_SUPPORT_EMAIL?.trim());

  return {
    label: "판매자 신청/지원 채널",
    evidence: hasApplicationUrl
      ? "판매자 신청 폼 설정됨"
      : hasSupportEmail
        ? "지원 이메일 fallback 설정됨"
        : "신청 폼과 지원 이메일 모두 누락",
    status: hasApplicationUrl || hasSupportEmail ? "PASS" : "WARN",
  };
}

function thresholdCheck(
  label: string,
  count: number,
  target: number,
  unit: string,
): ReleaseReadinessCheck {
  return {
    label,
    evidence: `${count}/${target}${unit}`,
    status: count >= target ? "PASS" : "WARN",
  };
}

function zeroCheck(label: string, count: number, unit: string): ReleaseReadinessCheck {
  return {
    label,
    evidence: `${count}${unit}`,
    status: count === 0 ? "PASS" : "WARN",
  };
}

function manualCheck(label: string, evidence: string): ReleaseReadinessCheck {
  return {
    label,
    evidence,
    status: "MANUAL",
  };
}

function countStatus(sections: ReleaseReadinessSection[], status: ReleaseReadinessStatus) {
  return sections.reduce(
    (sum, section) => sum + section.checks.filter((check) => check.status === status).length,
    0,
  );
}
