import { ArrowLeft, LockKeyhole, ShoppingBag, ShieldAlert } from "lucide-react";
import Link from "next/link";

type ForbiddenPageProps = {
  searchParams: Promise<{
    reason?: string;
    next?: string;
  }>;
};

export const metadata = {
  title: "접근 권한 필요 | CodeSwap",
  description: "CodeSwap 권한 안내 화면",
};

const reasonCopy = {
  admin: {
    eyebrow: "ADMIN REQUIRED",
    title: "운영자 권한이 필요합니다",
    description:
      "이 화면은 관리자 프로필만 접근할 수 있습니다. 권한이 필요하면 기존 운영자에게 계정 승격을 요청하세요.",
    icon: ShieldAlert,
    primaryHref: "/",
    primaryLabel: "마켓으로 돌아가기",
  },
  purchase: {
    eyebrow: "PURCHASE REQUIRED",
    title: "구매 자료 접근 권한이 없습니다",
    description:
      "이 자료는 결제 완료 후 생성되는 라이브러리 권한이 있어야 열 수 있습니다. 구매 내역을 확인하거나 마켓에서 상품을 다시 확인하세요.",
    icon: ShoppingBag,
    primaryHref: "/library",
    primaryLabel: "내 라이브러리 보기",
  },
};

export default async function ForbiddenPage({ searchParams }: ForbiddenPageProps) {
  const { reason, next } = await searchParams;
  const copy = reason === "purchase" ? reasonCopy.purchase : reasonCopy.admin;
  const Icon = copy.icon;
  const safeNext = getSafeReturnPath(next);

  return (
    <main className="result-shell">
      <section className="result-panel">
        <Icon className="result-icon fail" size={42} />
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p>{copy.description}</p>
        <dl className="result-list">
          <div>
            <dt>요청 경로</dt>
            <dd>{safeNext}</dd>
          </div>
          <div>
            <dt>필요 조치</dt>
            <dd>{reason === "purchase" ? "구매 완료 또는 계정 확인" : "ADMIN role 확인"}</dd>
          </div>
        </dl>
        <div className="result-actions">
          <Link className="primary-action" href={copy.primaryHref}>
            {copy.primaryLabel}
            <ArrowLeft size={18} />
          </Link>
          <Link className="secondary-action" href="/login">
            다른 계정으로 로그인
            <LockKeyhole size={17} />
          </Link>
        </div>
      </section>
    </main>
  );
}

function getSafeReturnPath(returnPath?: string) {
  if (!returnPath || !returnPath.startsWith("/") || returnPath.startsWith("//")) {
    return "/";
  }

  return returnPath;
}
