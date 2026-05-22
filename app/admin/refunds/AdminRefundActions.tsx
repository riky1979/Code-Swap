"use client";

import { CheckCircle2, Clock3, XCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ResultToast } from "@/components/ResultToast";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import type { AdminRefundRequest } from "@/lib/admin-refund-queries";

type AdminRefundActionsProps = {
  currentStatus: AdminRefundRequest["status"];
  initialAdminNote: string;
  refundRequestId: string;
};

type RefundAction = "approve" | "reject" | "review";

async function getAuthorizationHeader() {
  const supabase = createSupabaseBrowserClient();

  if (!supabase) {
    return null;
  }

  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  return token ? `Bearer ${token}` : null;
}

export function AdminRefundActions({
  currentStatus,
  initialAdminNote,
  refundRequestId,
}: AdminRefundActionsProps) {
  const router = useRouter();
  const [adminNote, setAdminNote] = useState(initialAdminNote);
  const [message, setMessage] = useState("처리 대기");
  const [messageStatus, setMessageStatus] =
    useState<"idle" | "pending" | "success" | "error">("idle");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function resolveRefund(action: RefundAction) {
    setIsSubmitting(true);
    setMessage("처리 중...");
    setMessageStatus("pending");

    try {
      const authorization = await getAuthorizationHeader();
      const response = await fetch(`/api/admin/refunds/${refundRequestId}/resolve`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(authorization ? { Authorization: authorization } : {}),
        },
        body: JSON.stringify({
          action,
          adminNote,
        }),
      });
      const result = (await response.json()) as {
        refundStatus?: string;
        orderStatus?: string | null;
        error?: string;
      };

      if (!response.ok || result.error) {
        setMessage(result.error ?? "환불 처리 실패");
        setMessageStatus("error");
        return;
      }

      const orderMessage = result.orderStatus ? ` / 주문 ${result.orderStatus}` : "";
      setMessage(`${getActionSuccessMessage(action)} · ${result.refundStatus}${orderMessage}`);
      setMessageStatus("success");
      router.refresh();
    } catch {
      setMessage("환불 처리 실패");
      setMessageStatus("error");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="review-actions">
      <label className="field">
        <span>운영자 메모</span>
        <textarea
          rows={4}
          value={adminNote}
          onChange={(event) => setAdminNote(event.target.value)}
          placeholder="승인 또는 반려 판단 근거"
        />
      </label>
      <button
        className="secondary-action compact-action"
        disabled={isSubmitting}
        type="button"
        onClick={() => resolveRefund("review")}
      >
        {currentStatus === "REVIEWING" ? "검토 메모 저장" : "검토 중 저장"}
        <Clock3 size={17} />
      </button>
      <button
        className="primary-action compact-action"
        disabled={isSubmitting}
        type="button"
        onClick={() => resolveRefund("approve")}
      >
        환불 승인
        <CheckCircle2 size={17} />
      </button>
      <button
        className="danger-action compact-action"
        disabled={isSubmitting}
        type="button"
        onClick={() => resolveRefund("reject")}
      >
        환불 반려
        <XCircle size={17} />
      </button>
      <ResultToast status={messageStatus} title={getToastTitle(messageStatus)}>
        {message}
      </ResultToast>
    </div>
  );
}

function getActionSuccessMessage(action: RefundAction) {
  return action === "review" ? "검토 상태 저장 완료" : "처리 완료";
}

function getToastTitle(status: "idle" | "pending" | "success" | "error") {
  if (status === "success") {
    return "환불 처리 완료";
  }

  if (status === "error") {
    return "환불 처리 실패";
  }

  if (status === "pending") {
    return "환불 처리 중";
  }

  return "환불 처리 대기";
}
