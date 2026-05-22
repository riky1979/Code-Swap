import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isProductionDeployment } from "@/lib/runtime-guards";

export type EmailNotification = {
  id: string;
  mode: "mock_email" | "resend_email";
  channel: "email";
  type: "ORDER_DELIVERED" | "REFUND_REQUESTED" | "REFUND_RESOLVED" | "SELLER_INQUIRY";
  to: string;
  subject: string;
  queuedAt: string;
  providerMessageId?: string;
  providerError?: string;
  metadata: Record<string, string | number | null>;
};

type CreateEmailNotificationInput = {
  type: EmailNotification["type"];
  to: string | null | undefined;
  subject: string;
  metadata: EmailNotification["metadata"];
};

type SendEmailNotificationOptions = {
  queueOnFailure?: boolean;
};

export type MockEmailNotification = EmailNotification & {
  mode: "mock_email";
};

export function createMockEmailNotification({
  type,
  to,
  subject,
  metadata,
}: CreateEmailNotificationInput): MockEmailNotification {
  const notification = {
    id: createNotificationId(),
    mode: "mock_email",
    channel: "email",
    type,
    to: to || "unknown@codeswap.local",
    subject,
    queuedAt: new Date().toISOString(),
    metadata,
  } satisfies MockEmailNotification;

  if (process.env.CODESWAP_LOG_MOCK_EMAILS !== "false") {
    console.info("[codeswap:mock-email]", notification);
  }

  return notification;
}

export async function sendEmailNotification(
  input: CreateEmailNotificationInput,
  options: SendEmailNotificationOptions = {},
): Promise<EmailNotification> {
  if (process.env.CODESWAP_EMAIL_PROVIDER !== "resend") {
    if (isProductionDeployment()) {
      return createQueuedProviderErrorNotification(
        input,
        input.to || "unknown@codeswap.local",
        "EMAIL_PROVIDER_NOT_CONFIGURED",
        options,
      );
    }

    return createMockEmailNotification(input);
  }

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.CODESWAP_EMAIL_FROM;

  if (!apiKey || !from) {
    if (isProductionDeployment()) {
      return createQueuedProviderErrorNotification(
        input,
        input.to || "unknown@codeswap.local",
        "RESEND_CONFIG_MISSING",
        options,
      );
    }

    return createMockEmailNotification(input);
  }

  const to = input.to || "unknown@codeswap.local";

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": createNotificationId(),
      },
      body: JSON.stringify({
        from,
        to,
        subject: input.subject,
        text: renderEmailText(input),
      }),
    });
    const result = (await response.json().catch(() => ({}))) as {
      id?: string;
      message?: string;
      error?: string;
    };

    if (!response.ok) {
      return createQueuedProviderErrorNotification(
        input,
        to,
        result.message ?? result.error,
        options,
      );
    }

    return {
      id: createNotificationId(),
      mode: "resend_email",
      channel: "email",
      type: input.type,
      to,
      subject: input.subject,
      queuedAt: new Date().toISOString(),
      providerMessageId: result.id,
      metadata: input.metadata,
    };
  } catch (error) {
    return createQueuedProviderErrorNotification(
      input,
      to,
      error instanceof Error ? error.message : "RESEND_SEND_FAILED",
      options,
    );
  }
}

async function createQueuedProviderErrorNotification(
  input: CreateEmailNotificationInput,
  to: string,
  providerError: string | undefined,
  options: SendEmailNotificationOptions,
) {
  const notification = createProviderErrorNotification(input, to, providerError);

  if (options.queueOnFailure !== false) {
    await queueFailedEmailNotification(input, notification);
  }

  return notification;
}

function createProviderErrorNotification(
  input: CreateEmailNotificationInput,
  to: string,
  providerError = "RESEND_SEND_FAILED",
): EmailNotification {
  return {
    id: createNotificationId(),
    mode: "resend_email",
    channel: "email",
    type: input.type,
    to,
    subject: input.subject,
    queuedAt: new Date().toISOString(),
    providerError,
    metadata: input.metadata,
  };
}

export async function queueFailedEmailNotification(
  input: CreateEmailNotificationInput,
  notification: EmailNotification,
) {
  const supabase = createSupabaseAdminClient();

  if (!supabase || !notification.providerError) {
    return null;
  }

  const { data, error } = await supabase
    .from("notification_events")
    .insert({
      id: notification.id,
      channel: "email",
      provider: "resend",
      type: input.type,
      status: "PENDING",
      recipient: notification.to,
      subject: input.subject,
      payload: input.metadata,
      provider_error: notification.providerError,
      attempts: 0,
      next_attempt_at: new Date().toISOString(),
    })
    .select("id")
    .single();

  if (error) {
    console.warn("[codeswap:notification-queue-failed]", error.message);
    return null;
  }

  return data?.id as string | undefined;
}

function renderEmailText(input: CreateEmailNotificationInput) {
  const metadata = Object.entries(input.metadata)
    .map(([key, value]) => `${key}: ${value ?? "-"}`)
    .join("\n");

  return `${input.subject}\n\n${metadata}\n\nCodeSwap`;
}

function createNotificationId() {
  return globalThis.crypto?.randomUUID?.() ?? `mock-email-${Date.now()}`;
}
