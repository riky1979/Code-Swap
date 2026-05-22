import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Rocket,
  ShieldAlert,
} from "lucide-react";
import Link from "next/link";
import {
  getAdminReleaseReadiness,
  type ReleaseReadinessStatus,
} from "@/lib/admin-release-readiness";
import { requireAdminAccess } from "@/lib/auth/server";

export const metadata = {
  title: "릴리스 준비 상태 | CodeSwap",
  description: "CodeSwap 유료 베타 Go/No-Go 준비 상태",
};

export const dynamic = "force-dynamic";

export default async function AdminReleasePage() {
  await requireAdminAccess("/admin/release");
  const readiness = await getAdminReleaseReadiness();

  return (
    <main className="admin-shell">
      <header className="detail-nav">
        <Link className="back-link" href="/admin">
          <ArrowLeft size={18} />
          관리자 대시보드
        </Link>
        <Link className="brand compact" href="/">
          <span className="brand-mark">CS</span>
          <span>CodeSwap</span>
        </Link>
      </header>

      <section className="admin-heading">
        <p className="eyebrow">RELEASE READINESS</p>
        <h1>릴리스 준비 상태</h1>
        <p>
          유료 베타 공개 전 Go/No-Go 기준을 확인합니다. 비밀값은 표시하지 않고
          환경변수 존재 여부와 운영 확인 필요 항목만 보여줍니다.
        </p>
      </section>

      <section className="admin-stats" aria-label="Release readiness summary">
        <article>
          <CheckCircle2 size={20} />
          <p>통과</p>
          <strong>{readiness.passCount}개</strong>
        </article>
        <article>
          <AlertTriangle size={20} />
          <p>확인 필요</p>
          <strong>{readiness.warnCount}개</strong>
        </article>
        <article>
          <Clock3 size={20} />
          <p>수동 확인</p>
          <strong>{readiness.manualCount}개</strong>
        </article>
        <article>
          <ShieldAlert size={20} />
          <p>차단</p>
          <strong>{readiness.blockedCount}개</strong>
        </article>
      </section>

      <section className="review-queue">
        {readiness.sections.map((section) => (
          <section className="admin-panel" key={section.title}>
            <div className="section-heading">
              <Rocket size={20} />
              <h2>{section.title}</h2>
            </div>
            <div className="admin-queue-list">
              {section.checks.map((check) => (
                <article key={check.label}>
                  <div>
                    <p className="listing-type">{getStatusLabel(check.status)}</p>
                    <h3>{check.label}</h3>
                    <span>{check.evidence}</span>
                  </div>
                  <span className={statusClassName(check.status)}>
                    {getStatusLabel(check.status)}
                  </span>
                </article>
              ))}
            </div>
          </section>
        ))}
      </section>

      <section className="admin-panel">
        <div className="section-heading">
          <ClipboardCheck size={20} />
          <h2>릴리스 기록</h2>
        </div>
        <p className="admin-empty">
          공개 전 `npm run check:release`, Supabase production smoke, TossPayments 실결제
          리허설 결과를 PR 또는 운영 기록에 남깁니다.
        </p>
      </section>
    </main>
  );
}

function getStatusLabel(status: ReleaseReadinessStatus) {
  if (status === "PASS") {
    return "통과";
  }

  if (status === "MANUAL") {
    return "수동 확인";
  }

  if (status === "BLOCKED") {
    return "차단";
  }

  return "확인 필요";
}

function statusClassName(status: ReleaseReadinessStatus) {
  if (status === "PASS") {
    return "review-check ok";
  }

  if (status === "BLOCKED") {
    return "review-check missing";
  }

  return "review-check pending";
}
