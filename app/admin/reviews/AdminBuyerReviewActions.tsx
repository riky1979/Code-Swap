"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type AdminBuyerReviewActionsProps = {
  reviewId: string;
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

export function AdminBuyerReviewActions({ reviewId }: AdminBuyerReviewActionsProps) {
  const router = useRouter();
  const [message, setMessage] = useState("숨김 대기");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function hideReview() {
    setIsSubmitting(true);
    setMessage("숨김 처리 중...");

    try {
      const authorization = await getAuthorizationHeader();
      const response = await fetch(`/api/admin/buyer-reviews/${reviewId}`, {
        method: "DELETE",
        headers: authorization ? { Authorization: authorization } : {},
      });
      const result = (await response.json()) as { error?: string };

      if (!response.ok || result.error) {
        setMessage(result.error ?? "숨김 처리 실패");
        return;
      }

      setMessage("숨김 처리 완료");
      router.refresh();
    } catch {
      setMessage("숨김 처리 실패");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="review-actions">
      <button
        className="danger-action compact-action"
        disabled={isSubmitting}
        type="button"
        onClick={hideReview}
      >
        리뷰 숨김
        <Trash2 size={17} />
      </button>
      <p>{message}</p>
    </div>
  );
}
