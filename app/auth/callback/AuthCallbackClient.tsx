"use client";

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type AuthCallbackClientProps = {
  returnPath: string;
};

export function AuthCallbackClient({ returnPath }: AuthCallbackClientProps) {
  const [message, setMessage] = useState("GitHub 로그인 결과를 확인하는 중입니다.");
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    let isActive = true;

    async function completeLogin() {
      const supabase = createSupabaseBrowserClient();

      if (!supabase) {
        setHasError(true);
        setMessage("Supabase 공개 환경변수가 없어 로그인을 완료할 수 없습니다.");
        return;
      }

      const currentUrl = new URL(window.location.href);
      const code = currentUrl.searchParams.get("code");

      try {
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);

          if (error) {
            throw error;
          }
        }

        const { data } = await supabase.auth.getSession();
        const token = data.session?.access_token;

        if (!token) {
          throw new Error("로그인 세션을 찾을 수 없습니다.");
        }

        const response = await fetch("/api/auth/profile", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        const result = (await response.json()) as { error?: string };

        if (!response.ok) {
          throw new Error(result.error ?? "사용자 프로필을 동기화할 수 없습니다.");
        }

        const sessionResponse = await fetch("/api/auth/session", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        const sessionResult = (await sessionResponse.json()) as { error?: string };

        if (!sessionResponse.ok) {
          throw new Error(sessionResult.error ?? "서버 세션을 저장할 수 없습니다.");
        }

        if (!isActive) {
          return;
        }

        setMessage("프로필 동기화가 완료되었습니다. 이동합니다.");
        window.location.replace(returnPath);
      } catch (error) {
        if (!isActive) {
          return;
        }

        setHasError(true);
        setMessage(error instanceof Error ? error.message : "로그인을 완료할 수 없습니다.");
      }
    }

    void completeLogin();

    return () => {
      isActive = false;
    };
  }, [returnPath]);

  return (
    <div className="auth-card">
      <div className="callback-status">
        {!hasError ? <Loader2 className="spin-icon" size={22} /> : null}
        <p>{message}</p>
      </div>
      {hasError ? (
        <div className="result-actions">
          <Link className="primary-action" href="/login">
            로그인 다시 시도
          </Link>
          <Link className="secondary-action" href={returnPath}>
            이전 화면으로 돌아가기
          </Link>
        </div>
      ) : null}
    </div>
  );
}
