import { ShieldCheck } from "lucide-react";
import Link from "next/link";
import { AuthCallbackClient } from "./AuthCallbackClient";

type AuthCallbackPageProps = {
  searchParams: Promise<{
    next?: string;
  }>;
};

export const metadata = {
  title: "로그인 처리 | CodeSwap",
  description: "CodeSwap GitHub OAuth callback 처리 화면",
};

export default async function AuthCallbackPage({ searchParams }: AuthCallbackPageProps) {
  const { next } = await searchParams;
  const returnPath = getSafeReturnPath(next);

  return (
    <main className="auth-shell">
      <section className="auth-panel">
        <Link className="brand compact" href="/">
          <span className="brand-mark">CS</span>
          <span>CodeSwap</span>
        </Link>

        <div className="auth-copy">
          <p className="eyebrow">AUTH CALLBACK</p>
          <h1>로그인을 완료하는 중</h1>
          <p>
            Supabase 세션을 저장하고 CodeSwap 사용자 프로필을 만든 뒤 요청한
            화면으로 이동합니다.
          </p>
        </div>

        <AuthCallbackClient returnPath={returnPath} />

        <div className="auth-return">
          <ShieldCheck size={18} />
          <span>완료 후 `{returnPath}` 화면으로 돌아갑니다.</span>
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
