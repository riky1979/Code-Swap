"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ResultToast } from "@/components/ResultToast";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type ConfirmState = {
  status: "idle" | "pending" | "success" | "error";
  message: string;
};

type PaymentConfirmStatusProps = {
  paymentKey?: string;
  orderId?: string;
  amount?: string;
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

export function PaymentConfirmStatus({ paymentKey, orderId, amount }: PaymentConfirmStatusProps) {
  const router = useRouter();
  const [confirmState, setConfirmState] = useState<ConfirmState>({
    status: paymentKey ? "pending" : "idle",
    message: paymentKey
      ? "TossPayments 승인 결과를 서버에서 확인하고 있습니다."
      : "목업 성공 흐름입니다. 실제 승인 검증은 paymentKey가 있을 때 실행됩니다.",
  });

  useEffect(() => {
    if (!paymentKey) {
      return;
    }

    if (!orderId || !amount) {
      setConfirmState({
        status: "error",
        message: "승인 검증에 필요한 orderId 또는 amount가 없습니다.",
      });
      return;
    }

    let isActive = true;

    async function confirmPayment() {
      setConfirmState({
        status: "pending",
        message: "TossPayments 승인 결과를 서버에서 확인하고 있습니다.",
      });

      try {
        const authorization = await getAuthorizationHeader();
        const response = await fetch("/api/payments/confirm", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(authorization ? { Authorization: authorization } : {}),
          },
          body: JSON.stringify({
            paymentKey,
            orderId,
            amount,
          }),
        });
        const result = (await response.json()) as { status?: string; message?: string; error?: string };

        if (!isActive) {
          return;
        }

        if (!response.ok) {
          setConfirmState({
            status: "error",
            message: result.message ?? result.error ?? "결제 승인 검증에 실패했습니다.",
          });
          return;
        }

        setConfirmState({
          status: "success",
          message:
            result.status === "DONE"
              ? "결제 승인이 확인되었습니다."
              : `결제 승인 응답 상태: ${result.status ?? "UNKNOWN"}`,
        });
        router.refresh();
      } catch (error) {
        if (!isActive) {
          return;
        }

        setConfirmState({
          status: "error",
          message: error instanceof Error ? error.message : "결제 승인 검증에 실패했습니다.",
        });
      }
    }

    void confirmPayment();

    return () => {
      isActive = false;
    };
  }, [amount, orderId, paymentKey, router]);

  return (
    <ResultToast status={confirmState.status} title={getToastTitle(confirmState.status)}>
      {confirmState.message}
    </ResultToast>
  );
}

function getToastTitle(status: ConfirmState["status"]) {
  if (status === "success") {
    return "결제 승인 완료";
  }

  if (status === "error") {
    return "결제 승인 실패";
  }

  return "결제 승인 확인";
}
