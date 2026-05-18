"use client";

import { CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type AdminReviewActionsProps = {
  listingId: string;
};

type ReviewAction = "approve" | "request_changes" | "reject";

async function getAuthorizationHeader() {
  const supabase = createSupabaseBrowserClient();

  if (!supabase) {
    return null;
  }

  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  return token ? `Bearer ${token}` : null;
}

export function AdminReviewActions({ listingId }: AdminReviewActionsProps) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("검토 대기");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submitReview(action: ReviewAction) {
    setIsSubmitting(true);
    setMessage("처리 중...");

    try {
      const authorization = await getAuthorizationHeader();
      const response = await fetch(`/api/admin/listings/${listingId}/review`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(authorization ? { Authorization: authorization } : {}),
        },
        body: JSON.stringify({ action, note }),
      });
      const result = (await response.json()) as { toStatus?: string; error?: string };

      if (!response.ok || result.error) {
        setMessage(result.error ?? "검토 처리 실패");
        return;
      }

      setMessage(`처리 완료 · ${result.toStatus}`);
      router.refresh();
    } catch {
      setMessage("검토 처리 실패");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="review-actions">
      <label className="field">
        <span>검토 노트</span>
        <textarea
          onChange={(event) => setNote(event.target.value)}
          placeholder="승인, 보완 요청, 반려 판단 근거를 남깁니다."
          rows={4}
          value={note}
        />
      </label>
      <button
        className="primary-action compact-action"
        disabled={isSubmitting}
        type="button"
        onClick={() => submitReview("approve")}
      >
        승인
        <CheckCircle2 size={17} />
      </button>
      <button
        className="secondary-action compact-action"
        disabled={isSubmitting}
        type="button"
        onClick={() => submitReview("request_changes")}
      >
        보완 요청
        <RotateCcw size={17} />
      </button>
      <button
        className="danger-action compact-action"
        disabled={isSubmitting}
        type="button"
        onClick={() => submitReview("reject")}
      >
        반려
        <XCircle size={17} />
      </button>
      <p>{message}</p>
    </div>
  );
}
