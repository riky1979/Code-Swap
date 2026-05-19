"use client";

import { GitBranch } from "lucide-react";
import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type LoginActionsProps = {
  returnPath: string;
};

export function LoginActions({ returnPath }: LoginActionsProps) {
  const [message, setMessage] = useState(
    "Supabase OAuth 설정이 있으면 GitHub 로그인으로 이동합니다.",
  );

  async function startGithubLogin() {
    const supabase = createSupabaseBrowserClient();

    if (!supabase) {
      setMessage("Supabase 공개 환경변수가 없어 OAuth를 시작할 수 없습니다.");
      return;
    }

    const redirectTo = new URL("/auth/callback", window.location.origin);
    redirectTo.searchParams.set("next", returnPath);

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "github",
      options: {
        redirectTo: redirectTo.toString(),
      },
    });

    if (error) {
      setMessage(error.message);
    }
  }

  return (
    <div className="auth-action-stack">
      <button className="github-button" onClick={startGithubLogin} type="button">
        <GitBranch size={20} />
        GitHub로 계속하기
      </button>
      <p>{message}</p>
    </div>
  );
}
