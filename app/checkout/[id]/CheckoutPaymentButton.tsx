"use client";

import { CreditCard } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type TossPayment = {
  requestPayment: (options: {
    method: "CARD";
    amount: {
      currency: "KRW";
      value: number;
    };
    orderId: string;
    orderName: string;
    successUrl: string;
    failUrl: string;
  }) => Promise<void>;
};

type TossPaymentsSdk = {
  payment: (options: { customerKey: string }) => TossPayment;
};

declare global {
  interface Window {
    TossPayments?: (clientKey: string) => TossPaymentsSdk;
  }
}

type CheckoutPaymentButtonProps = {
  listingId: string;
  title: string;
  priceKrw: number;
  allowMockPayment: boolean;
  mockSuccessHref: string;
  failHref: string;
};

const TOSS_SDK_URL = "https://js.tosspayments.com/v2/standard";
const tossClientKey = process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY;

function loadTossSdk() {
  return new Promise<void>((resolve, reject) => {
    if (window.TossPayments) {
      resolve();
      return;
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[src="${TOSS_SDK_URL}"]`,
    );

    if (existingScript) {
      existingScript.addEventListener("load", () => resolve(), { once: true });
      existingScript.addEventListener("error", () => reject(new Error("TossPayments SDK 로드 실패")), {
        once: true,
      });
      return;
    }

    const script = document.createElement("script");
    script.src = TOSS_SDK_URL;
    script.async = true;
    script.addEventListener("load", () => resolve(), { once: true });
    script.addEventListener("error", () => reject(new Error("TossPayments SDK 로드 실패")), {
      once: true,
    });
    document.head.appendChild(script);
  });
}

function getCustomerKey() {
  const storageKey = "codeswap_customer_key";
  const existingCustomerKey = window.localStorage.getItem(storageKey);

  if (existingCustomerKey) {
    return existingCustomerKey;
  }

  const customerKey =
    typeof window.crypto.randomUUID === "function"
      ? window.crypto.randomUUID()
      : `codeswap-${Date.now()}`;

  window.localStorage.setItem(storageKey, customerKey);
  return customerKey;
}

async function getAuthorizationHeader() {
  const supabase = createSupabaseBrowserClient();

  if (!supabase) {
    return null;
  }

  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  return token ? `Bearer ${token}` : null;
}

export function CheckoutPaymentButton({
  listingId,
  title,
  priceKrw,
  allowMockPayment,
  mockSuccessHref,
  failHref,
}: CheckoutPaymentButtonProps) {
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function requestPayment() {
    if (!tossClientKey) {
      return;
    }

    setErrorMessage("");
    setIsLoading(true);

    try {
      const authorization = await getAuthorizationHeader();
      const orderResponse = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(authorization ? { Authorization: authorization } : {}),
        },
        body: JSON.stringify({
          listingId,
          amount: priceKrw,
        }),
      });
      const orderResult = (await orderResponse.json()) as { orderId?: string; error?: string };

      if (!orderResponse.ok || !orderResult.orderId) {
        throw new Error(orderResult.error ?? "주문 생성에 실패했습니다.");
      }

      await loadTossSdk();

      if (!window.TossPayments) {
        throw new Error("TossPayments SDK를 초기화할 수 없습니다.");
      }

      const origin = window.location.origin;
      const payment = window.TossPayments(tossClientKey).payment({
        customerKey: getCustomerKey(),
      });

      await payment.requestPayment({
        method: "CARD",
        amount: {
          currency: "KRW",
          value: priceKrw,
        },
        orderId: orderResult.orderId,
        orderName: title,
        successUrl: `${origin}/checkout/success?listing=${encodeURIComponent(listingId)}`,
        failUrl: `${origin}${failHref}`,
      });
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "결제창 호출에 실패했습니다.");
    } finally {
      setIsLoading(false);
    }
  }

  if (!tossClientKey) {
    if (!allowMockPayment) {
      return (
        <div className="payment-action-stack">
          <button className="primary-action full-width" disabled type="button">
            결제 설정 필요
            <CreditCard size={18} />
          </button>
          <p className="payment-note error">
            배포 환경에서는 `NEXT_PUBLIC_TOSS_CLIENT_KEY` 없이 목업 결제 흐름을
            사용할 수 없습니다.
          </p>
        </div>
      );
    }

    return (
      <div className="payment-action-stack">
        <Link className="primary-action full-width" href={mockSuccessHref}>
          결제 목업 완료
          <CreditCard size={18} />
        </Link>
        <p className="payment-note">
          `NEXT_PUBLIC_TOSS_CLIENT_KEY`가 없어서 TossPayments 호출 대신 목업 성공
          흐름을 사용합니다.
        </p>
      </div>
    );
  }

  return (
    <div className="payment-action-stack">
      <button
        className="primary-action full-width"
        disabled={isLoading}
        type="button"
        onClick={requestPayment}
      >
        {isLoading ? "결제창 여는 중" : "TossPayments 샌드박스 결제"}
        <CreditCard size={18} />
      </button>
      {errorMessage ? <p className="payment-note error">{errorMessage}</p> : null}
    </div>
  );
}
