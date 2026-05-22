import { NextResponse } from "next/server";
import { EmailNotification, sendEmailNotification } from "@/lib/notifications";
import {
  createSellerInquiryNotificationUpdate,
  RetryNotificationStatus,
  shouldSyncSellerInquiryNotification,
} from "@/lib/notification-retry";
import { resolveRequestAdminId } from "@/lib/auth/request";
import {
  canUseRuntimeMockFallback,
  getProductionConfigError,
} from "@/lib/runtime-guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type NotificationRetryBody = {
  limit?: unknown;
};

type NotificationEventRow = {
  id: string;
  type: EmailNotification["type"];
  recipient: string;
  subject: string;
  payload: Record<string, string | number | null>;
  attempts: number;
};

const defaultMaxAttempts = 3;

export async function POST(request: Request) {
  const body = await parseBody(request);
  const supabase = createSupabaseAdminClient();
  const adminId = supabase ? await resolveAdminId(request, supabase) : null;

  if (!supabase || !adminId) {
    if (!canUseRuntimeMockFallback()) {
      return NextResponse.json(
        !supabase
          ? getProductionConfigError("notification_retry", [
              "NEXT_PUBLIC_SUPABASE_URL",
              "SUPABASE_SERVICE_ROLE_KEY",
            ])
          : { error: "ADMIN_REQUIRED" },
        { status: !supabase ? 500 : 401 },
      );
    }

    return NextResponse.json({
      mode: "mock",
      retried: 0,
      updated: [],
    });
  }

  if (
    process.env.CODESWAP_EMAIL_PROVIDER !== "resend" ||
    !process.env.RESEND_API_KEY ||
    !process.env.CODESWAP_EMAIL_FROM
  ) {
    return NextResponse.json(
      { error: "EMAIL_PROVIDER_NOT_CONFIGURED" },
      { status: 400 },
    );
  }

  const maxAttempts = getMaxAttempts();
  const limit = getLimit(body.limit);
  const { data, error } = await supabase
    .from("notification_events")
    .select("id, type, recipient, subject, payload, attempts")
    .in("status", ["PENDING", "FAILED"])
    .lte("next_attempt_at", new Date().toISOString())
    .lt("attempts", maxAttempts)
    .order("next_attempt_at", { ascending: true })
    .limit(limit);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const rows = (data ?? []) as NotificationEventRow[];
  const updated = [];

  for (const row of rows) {
    const notification = await sendEmailNotification(
      {
        type: row.type,
        to: row.recipient,
        subject: row.subject,
        metadata: row.payload,
      },
      { queueOnFailure: false },
    );
    const nextAttempts = row.attempts + 1;

    if (!notification.providerError) {
      const updateResult = await supabase
        .from("notification_events")
        .update({
          status: "SENT",
          provider_message_id: notification.providerMessageId ?? null,
          provider_error: null,
          attempts: nextAttempts,
          sent_at: new Date().toISOString(),
        })
        .eq("id", row.id);

      if (updateResult.error) {
        return NextResponse.json({ error: updateResult.error.message }, { status: 500 });
      }

      if (shouldSyncSellerInquiryNotification(row.type)) {
        await syncSellerInquiryNotificationStatus(supabase, row.id, {
          providerError: null,
          providerMessageId: notification.providerMessageId ?? null,
          status: "SENT",
        });
      }
      updated.push({ id: row.id, status: "SENT" });
      continue;
    }

    const status = nextAttempts >= maxAttempts ? "DEAD" : "FAILED";
    const updateResult = await supabase
      .from("notification_events")
      .update({
        status,
        provider_error: notification.providerError,
        attempts: nextAttempts,
        next_attempt_at: getNextAttemptAt(nextAttempts),
      })
      .eq("id", row.id);

    if (updateResult.error) {
      return NextResponse.json({ error: updateResult.error.message }, { status: 500 });
    }

    if (shouldSyncSellerInquiryNotification(row.type)) {
      await syncSellerInquiryNotificationStatus(supabase, row.id, {
        providerError: notification.providerError,
        providerMessageId: null,
        status,
      });
    }
    updated.push({ id: row.id, status });
  }

  return NextResponse.json({
    mode: "supabase",
    retried: rows.length,
    updated,
  });
}

async function parseBody(request: Request): Promise<NotificationRetryBody> {
  try {
    return (await request.json()) as NotificationRetryBody;
  } catch {
    return {};
  }
}

async function resolveAdminId(
  request: Request,
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
) {
  return (await resolveRequestAdminId(request, supabase)) ??
    (canUseRuntimeMockFallback() ? process.env.CODESWAP_DEV_ADMIN_ID : null) ??
    null;
}

function getLimit(value: unknown) {
  const limit = typeof value === "number" ? value : Number(value);
  return Number.isInteger(limit) && limit > 0 && limit <= 50 ? limit : 10;
}

function getMaxAttempts() {
  const configured = Number(process.env.CODESWAP_NOTIFICATION_MAX_ATTEMPTS);
  return Number.isInteger(configured) && configured > 0
    ? configured
    : defaultMaxAttempts;
}

function getNextAttemptAt(attempts: number) {
  const delayMinutes = Math.min(60, 2 ** attempts);
  return new Date(Date.now() + delayMinutes * 60 * 1000).toISOString();
}

async function syncSellerInquiryNotificationStatus(
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
  inquiryId: string,
  update: {
    providerError: string | null;
    providerMessageId: string | null;
    status: RetryNotificationStatus;
  },
) {
  const { error } = await supabase
    .from("seller_inquiries")
    .update(createSellerInquiryNotificationUpdate(update))
    .eq("id", inquiryId);

  if (error) {
    console.warn("[codeswap:seller-inquiry-notification-sync-failed]", error.message);
  }
}
