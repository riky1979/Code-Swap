"use client";

import { Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ResultToast } from "@/components/ResultToast";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type RefundRequestFormProps = {
  orderId: string;
};

const reasonOptions = [
  {
    label: "핵심 기능이 동작하지 않음",
    value: "CORE_FEATURE_NOT_WORKING",
  },
  {
    label: "상품 설명과 제공 자료가 다름",
    value: "DESCRIPTION_MISMATCH",
  },
  {
    label: "다운로드 파일이 누락됨",
    value: "MISSING_FILE",
  },
  {
    label: "기타",
    value: "OTHER",
  },
];

async function getAuthorizationHeader() {
  const supabase = createSupabaseBrowserClient();

  if (!supabase) {
    return null;
  }

  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  return token ? `Bearer ${token}` : null;
}

export function RefundRequestForm({ orderId }: RefundRequestFormProps) {
  const router = useRouter();
  const [reasonCode, setReasonCode] = useState(reasonOptions[0].value);
  const [description, setDescription] = useState("");
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);
  const [message, setMessage] = useState("문제 상황을 구체적으로 작성해 주세요.");
  const [messageStatus, setMessageStatus] =
    useState<"idle" | "pending" | "success" | "error">("idle");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  async function submitRefundRequest() {
    setIsSubmitting(true);
    setMessage("환불 요청을 접수하는 중입니다.");
    setMessageStatus("pending");

    try {
      const authorization = await getAuthorizationHeader();
      const evidenceAssetId = evidenceFile
        ? await uploadEvidenceFile(evidenceFile, authorization)
        : null;

      if (evidenceFile && !evidenceAssetId) {
        setMessageStatus("error");
        return;
      }

      const response = await fetch("/api/refunds", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(authorization ? { Authorization: authorization } : {}),
        },
        body: JSON.stringify({
          orderId,
          reasonCode,
          description,
          evidenceAssetId,
        }),
      });
      const result = (await response.json()) as { refundRequestId?: string; error?: string };

      if (!response.ok || result.error) {
        setMessage(result.error ?? "환불 요청 접수에 실패했습니다.");
        setMessageStatus("error");
        return;
      }

      setMessage(`환불 요청이 접수되었습니다. 접수 ID: ${result.refundRequestId}`);
      setMessageStatus("success");
      setIsSubmitted(true);
      router.refresh();
    } catch {
      setMessage("환불 요청 접수에 실패했습니다.");
      setMessageStatus("error");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function uploadEvidenceFile(file: File, authorization: string | null) {
    setMessage("증빙 파일을 업로드하는 중입니다.");
    setMessageStatus("pending");

    const formData = new FormData();
    formData.append("orderId", orderId);
    formData.append("file", file);

    const response = await fetch("/api/refunds/evidence", {
      method: "POST",
      headers: {
        ...(authorization ? { Authorization: authorization } : {}),
      },
      body: formData,
    });
    const result = (await response.json()) as { assetId?: string; error?: string };

    if (!response.ok || !result.assetId) {
      setMessage(result.error ?? "증빙 파일 업로드에 실패했습니다.");
      setMessageStatus("error");
      return null;
    }

    return result.assetId;
  }

  return (
    <div className="refund-form">
      <label className="field">
        <span>환불 사유</span>
        <select
          disabled={isSubmitted}
          value={reasonCode}
          onChange={(event) => setReasonCode(event.target.value)}
        >
          {reasonOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>상세 설명</span>
        <textarea
          rows={8}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          disabled={isSubmitted}
          placeholder="예: README의 설치 순서대로 진행했지만 결제 승인 API에서 500 오류가 발생합니다. 실행 환경과 오류 로그를 함께 적어주세요."
        />
        <small>
          24시간 이후 요청은 설명 불일치, 필수 파일 누락, 자료 접근 장애, 권리 문제처럼
          중대 예외 사유와 증빙을 함께 적어주세요.
        </small>
      </label>
      <label className="field">
        <span>증빙 첨부</span>
        <input
          accept=".png,.jpg,.jpeg,.webp,.gif,.pdf,.txt,.log,.md"
          type="file"
          disabled={isSubmitted}
          onChange={(event) => setEvidenceFile(event.target.files?.[0] ?? null)}
        />
        <small>
          스크린샷, 로그, PDF, 텍스트 파일을 첨부할 수 있습니다. 기본 최대 용량은 10MiB입니다.
        </small>
      </label>
      <button
        className="primary-action"
        disabled={isSubmitted || isSubmitting || description.trim().length < 20}
        type="button"
        onClick={submitRefundRequest}
      >
        {isSubmitted ? "환불 요청 접수됨" : "환불 요청 제출"}
        <Send size={18} />
      </button>
      <ResultToast status={messageStatus} title={getToastTitle(messageStatus)}>
        {message}
      </ResultToast>
    </div>
  );
}

function getToastTitle(status: "idle" | "pending" | "success" | "error") {
  if (status === "success") {
    return "환불 요청 접수 완료";
  }

  if (status === "error") {
    return "환불 요청 실패";
  }

  if (status === "pending") {
    return "환불 요청 처리 중";
  }

  return "환불 요청 안내";
}
