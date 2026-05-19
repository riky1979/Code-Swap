"use client";

import { Send, Star } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ResultToast } from "@/components/ResultToast";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type ReviewFormProps = {
  initialBody?: string;
  initialRating?: number;
  initialSetupSuccess?: boolean;
  initialTitle?: string;
  orderId: string;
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

export function ReviewForm({
  initialBody = "",
  initialRating = 5,
  initialSetupSuccess = true,
  initialTitle = "",
  orderId,
}: ReviewFormProps) {
  const router = useRouter();
  const [rating, setRating] = useState(initialRating);
  const [title, setTitle] = useState(initialTitle);
  const [body, setBody] = useState(initialBody);
  const [setupSuccess, setSetupSuccess] = useState(initialSetupSuccess);
  const [message, setMessage] = useState("실행 경험과 문서 품질을 짧게 남겨 주세요.");
  const [messageStatus, setMessageStatus] =
    useState<"idle" | "pending" | "success" | "error">("idle");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submitReview() {
    setIsSubmitting(true);
    setMessage("리뷰를 저장하는 중입니다.");
    setMessageStatus("pending");

    try {
      const authorization = await getAuthorizationHeader();
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(authorization ? { Authorization: authorization } : {}),
        },
        body: JSON.stringify({
          orderId,
          rating,
          title,
          body,
          setupSuccess,
        }),
      });
      const result = (await response.json()) as {
        action?: "created" | "updated";
        error?: string;
        reviewId?: string;
      };

      if (!response.ok || result.error) {
        setMessage(result.error ?? "리뷰 저장에 실패했습니다.");
        setMessageStatus("error");
        return;
      }

      setMessage(
        `${result.action === "updated" ? "리뷰가 수정되었습니다" : "리뷰가 등록되었습니다"}. 리뷰 ID: ${result.reviewId}`,
      );
      setMessageStatus("success");
      router.refresh();
    } catch {
      setMessage("리뷰 저장에 실패했습니다.");
      setMessageStatus("error");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="refund-form">
      <label className="field">
        <span>평점</span>
        <select
          value={rating}
          onChange={(event) => setRating(Number(event.target.value))}
        >
          {[5, 4.5, 4, 3.5, 3, 2, 1].map((value) => (
            <option key={value} value={value}>
              {value}/5
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>리뷰 제목</span>
        <input
          maxLength={120}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="예: 결제 플로우 검증 시간을 줄였습니다"
        />
      </label>
      <label className="field">
        <span>리뷰 본문</span>
        <textarea
          rows={7}
          maxLength={1000}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder="실행 성공 여부, 문서 품질, 설정 난이도, 보완되면 좋은 점을 남겨 주세요."
        />
      </label>
      <label className="field">
        <span>실행 결과</span>
        <select
          value={setupSuccess ? "true" : "false"}
          onChange={(event) => setSetupSuccess(event.target.value === "true")}
        >
          <option value="true">문서대로 실행 성공</option>
          <option value="false">일부 보완 필요</option>
        </select>
      </label>
      <button
        className="primary-action"
        disabled={isSubmitting || title.trim().length < 3 || body.trim().length < 10}
        type="button"
        onClick={submitReview}
      >
        리뷰 저장
        <Send size={18} />
      </button>
      <ResultToast status={messageStatus} title={getToastTitle(messageStatus)}>
        <span className="callback-status">
          {messageStatus === "pending" ? <Star className="spin-icon" size={16} /> : null}
          {message}
        </span>
      </ResultToast>
    </div>
  );
}

function getToastTitle(status: "idle" | "pending" | "success" | "error") {
  if (status === "success") {
    return "리뷰 저장 완료";
  }

  if (status === "error") {
    return "리뷰 저장 실패";
  }

  if (status === "pending") {
    return "리뷰 저장 중";
  }

  return "리뷰 작성 안내";
}
