import {
  ArrowLeft,
  BarChart3,
  BellRing,
  CheckCircle2,
  CircleDollarSign,
  ClipboardCheck,
  Clock3,
  LifeBuoy,
  PackageCheck,
  ShoppingCart,
} from "lucide-react";
import Link from "next/link";
import {
  getAdminLaunchSnapshot,
  type LaunchMetricStatus,
} from "@/lib/admin-launch-queries";
import { requireAdminAccess } from "@/lib/auth/server";

export const metadata = {
  title: "출시 운영 점검 | CodeSwap",
  description: "CodeSwap 유료 베타 출시 후 24시간 점검과 4주 KPI",
};

export const dynamic = "force-dynamic";

export default async function AdminLaunchPage() {
  await requireAdminAccess("/admin/launch");
  const snapshot = await getAdminLaunchSnapshot();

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
        <p className="eyebrow">LAUNCH OPERATIONS</p>
        <h1>출시 운영 점검</h1>
        <p>
          유료 베타 공개 후 첫 24시간 점검과 첫 4주 KPI를 한 화면에서 확인합니다.
          자동 분석 도입 전까지는 DB 스냅샷과 수동 집계표를 함께 사용합니다.
        </p>
      </section>

      <section className="admin-stats" aria-label="Launch operations summary">
        <article>
          <PackageCheck size={20} />
          <p>ACTIVE 상품</p>
          <strong>{snapshot.activeListingCount}개</strong>
        </article>
        <article>
          <ShoppingCart size={20} />
          <p>주문</p>
          <strong>{snapshot.orderCount}건</strong>
        </article>
        <article>
          <LifeBuoy size={20} />
          <p>열린 환불</p>
          <strong>{snapshot.openRefundCount}건</strong>
        </article>
        <article>
          <BellRing size={20} />
          <p>알림 재시도</p>
          <strong>{snapshot.notificationDueCount}건</strong>
        </article>
      </section>

      <section className="admin-panel">
        <div className="section-heading">
          <ClipboardCheck size={20} />
          <h2>출시 후 24시간 점검</h2>
        </div>
        <div className="admin-queue-list">
          {snapshot.checklist.map((item) => (
            <article key={item.label}>
              <div>
                <p className="listing-type">{getStatusLabel(item.status)}</p>
                <h3>{item.label}</h3>
                <span>{item.owner} · {item.evidence}</span>
              </div>
              <span className={statusClassName(item.status)}>
                {getStatusLabel(item.status)}
              </span>
            </article>
          ))}
        </div>
      </section>

      <section className="admin-panel">
        <div className="section-heading">
          <BarChart3 size={20} />
          <h2>4주 KPI 수동 집계표</h2>
        </div>
        <div className="review-queue">
          {snapshot.metrics.map((metric) => (
            <article className="review-card" key={metric.label}>
              <div className="review-card-main">
                <div>
                  <p className="listing-type">{getStatusLabel(metric.status)}</p>
                  <h2>{metric.label}</h2>
                  <p>{metric.source}</p>
                </div>
                <dl className="review-meta">
                  <div>
                    <dt>목표</dt>
                    <dd>{metric.target}</dd>
                  </div>
                  <div>
                    <dt>현재값</dt>
                    <dd>{metric.current}</dd>
                  </div>
                  <div>
                    <dt>집계 방식</dt>
                    <dd>{metric.status === "MANUAL" ? "수동 입력" : "DB 스냅샷"}</dd>
                  </div>
                </dl>
              </div>
              <aside className="review-side">
                <div className="review-score">
                  {getStatusIcon(metric.status)}
                  <span>KPI 상태</span>
                  <strong>{getStatusLabel(metric.status)}</strong>
                </div>
              </aside>
            </article>
          ))}
        </div>
      </section>

      <section className="admin-panel">
        <div className="section-heading">
          <CircleDollarSign size={20} />
          <h2>운영 확인 링크</h2>
        </div>
        <div className="seller-dashboard-actions">
          <Link className="secondary-action compact-action" href="/admin/refunds">
            환불 큐
            <LifeBuoy size={17} />
          </Link>
          <Link className="secondary-action compact-action" href="/admin/notifications">
            알림 Outbox
            <BellRing size={17} />
          </Link>
          <Link className="secondary-action compact-action" href="/admin/settlements">
            정산 후보
            <CircleDollarSign size={17} />
          </Link>
        </div>
      </section>
    </main>
  );
}

function getStatusLabel(status: LaunchMetricStatus) {
  if (status === "OK") {
    return "정상";
  }

  if (status === "MANUAL") {
    return "수동 집계";
  }

  return "확인 필요";
}

function statusClassName(status: LaunchMetricStatus) {
  if (status === "OK") {
    return "review-check ok";
  }

  if (status === "MANUAL") {
    return "review-check pending";
  }

  return "review-check missing";
}

function getStatusIcon(status: LaunchMetricStatus) {
  if (status === "OK") {
    return <CheckCircle2 size={20} />;
  }

  if (status === "MANUAL") {
    return <Clock3 size={20} />;
  }

  return <BarChart3 size={20} />;
}
