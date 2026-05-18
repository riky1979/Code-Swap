"use client";

import { useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type AuthSessionCleanupProps = {
  shouldCleanup: boolean;
};

export function AuthSessionCleanup({ shouldCleanup }: AuthSessionCleanupProps) {
  const [message, setMessage] = useState(
    shouldCleanup ? "만료된 세션을 정리하는 중입니다." : "",
  );

  useEffect(() => {
    if (!shouldCleanup) {
      return;
    }

    async function cleanupSession() {
      const supabase = createSupabaseBrowserClient();

      await Promise.allSettled([
        fetch("/api/auth/session", { method: "DELETE" }),
        supabase ? supabase.auth.signOut() : Promise.resolve(),
      ]);

      setMessage("세션이 만료되었습니다. 다시 로그인하세요.");
    }

    void cleanupSession();
  }, [shouldCleanup]);

  return message ? <p className="auth-status-note">{message}</p> : null;
}
