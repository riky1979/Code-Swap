"use client";

import { RotateCcw } from "lucide-react";
import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type AdminNotificationRetryButtonProps = {
  limit?: number;
};

async function getAuthorizationHeader() {
  const supabase = createSupabaseBrowserClient();

  if (!supabase) {
    return null;
  }

  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  return token ? `Bearer ${token}` : null;
}

export function AdminNotificationRetryButton({
  limit = 10,
}: AdminNotificationRetryButtonProps) {
  const [message, setMessage] = useState("재시도 대기");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function retryNotifications() {
    setIsSubmitting(true);
    setMessage("재시도 중...");

    try {
      const authorization = await getAuthorizationHeader();
      const response = await fetch("/api/admin/notifications/retry", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(authorization ? { Authorization: authorization } : {}),
        },
        body: JSON.stringify({ limit }),
      });
      const result = (await response.json()) as {
        retried?: number;
        updated?: { id: string; status: string }[];
        error?: string;
      };

      if (!response.ok || result.error) {
        setMessage(result.error ?? "알림 재시도 실패");
        return;
      }

      setMessage(`재시도 완료 · ${result.retried ?? 0}건`);
    } catch {
      setMessage("알림 재시도 실패");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="review-actions">
      <button
        className="primary-action compact-action"
        disabled={isSubmitting}
        type="button"
        onClick={retryNotifications}
      >
        due 알림 재시도
        <RotateCcw size={17} />
      </button>
      <p>{message}</p>
    </div>
  );
}
