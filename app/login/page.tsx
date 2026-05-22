import { ArrowLeft, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { AuthSessionCleanup } from "./AuthSessionCleanup";
import { LoginActions } from "./LoginActions";

type LoginPageProps = {
  searchParams: Promise<{
    next?: string;
    reason?: string;
  }>;
};

export const metadata = {
  title: "로그인 | CodeSwap",
  description: "CodeSwap GitHub 로그인 화면",
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { next, reason } = await searchParams;
  const returnPath = getSafeReturnPath(next);
  const reasonMessage =
    reason === "config"
      ? "배포 환경의 Supabase 인증 설정을 확인한 뒤 다시 로그인해주세요."
      : null;

  return (
    <main className="auth-shell">
      <section className="auth-panel">
        <Link className="brand compact" href="/">
          <span className="brand-mark">CS</span>
          <span>CodeSwap</span>
        </Link>

        <div className="auth-copy">
          <p className="eyebrow">GITHUB LOGIN</p>
          <h1>개발자 계정으로 시작하기</h1>
          <p>
            MVP 기본 로그인은 GitHub OAuth입니다. 로그인 후 CodeSwap 프로필을
            동기화하고 요청한 화면으로 돌아갑니다.
          </p>
        </div>

        <div className="auth-card">
          <AuthSessionCleanup shouldCleanup={reason === "expired"} />
          <LoginActions returnPath={returnPath} />
          {reasonMessage ? <p className="payment-note error">{reasonMessage}</p> : null}
          <div className="auth-return">
            <ShieldCheck size={18} />
            <span>로그인 후 `{returnPath}` 화면으로 돌아갑니다.</span>
          </div>
          <p>
            계속 진행하면 CodeSwap의 약관과 개인정보 처리방침에 동의한 것으로
            간주됩니다.
          </p>
        </div>

        <Link className="back-link" href={returnPath}>
          <ArrowLeft size={18} />
          이전 화면으로 돌아가기
        </Link>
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
