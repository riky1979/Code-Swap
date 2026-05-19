import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export type AdminNotificationEvent = {
  id: string;
  channel: "email";
  provider: string;
  type: "ORDER_DELIVERED" | "REFUND_REQUESTED" | "REFUND_RESOLVED" | "SELLER_INQUIRY";
  status: "PENDING" | "SENT" | "FAILED" | "DEAD";
  recipient: string;
  subject: string;
  payload: Record<string, unknown>;
  attempts: number;
  nextAttemptAt: string;
  sentAt: string | null;
  providerError: string | null;
  providerMessageId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AdminNotificationStatusFilter =
  | "ALL"
  | "PENDING"
  | "FAILED"
  | "SENT"
  | "DEAD";

export type AdminNotificationTypeFilter = "ALL" | AdminNotificationEvent["type"];

type NotificationEventRow = {
  id: string;
  channel: AdminNotificationEvent["channel"];
  provider: string;
  type: AdminNotificationEvent["type"];
  status: AdminNotificationEvent["status"];
  recipient: string;
  subject: string;
  payload: Record<string, unknown> | null;
  attempts: number;
  next_attempt_at: string;
  sent_at: string | null;
  provider_error: string | null;
  provider_message_id: string | null;
  created_at: string;
  updated_at: string;
};

const notificationEventSelect = `
  id,
  channel,
  provider,
  type,
  status,
  recipient,
  subject,
  payload,
  attempts,
  next_attempt_at,
  sent_at,
  provider_error,
  provider_message_id,
  created_at,
  updated_at
`;

export async function getAdminNotificationEvents(
  statusFilter: AdminNotificationStatusFilter = "ALL",
  typeFilter: AdminNotificationTypeFilter = "ALL",
): Promise<AdminNotificationEvent[]> {
  const supabase = createSupabaseAdminClient();

  if (!supabase) {
    return filterNotificationEvents(getFallbackNotificationEvents(), statusFilter, typeFilter);
  }

  let query = supabase
    .from("notification_events")
    .select(notificationEventSelect)
    .order("created_at", { ascending: false })
    .limit(50);

  if (statusFilter !== "ALL") {
    query = query.eq("status", statusFilter);
  }

  if (typeFilter !== "ALL") {
    query = query.eq("type", typeFilter);
  }

  const { data, error } = await query;

  if (error || !data) {
    return filterNotificationEvents(getFallbackNotificationEvents(), statusFilter, typeFilter);
  }

  return (data as unknown as NotificationEventRow[]).map(mapNotificationEvent);
}

export function getAdminNotificationSummary(events: AdminNotificationEvent[]) {
  const now = Date.now();

  return {
    pendingCount: events.filter((event) => event.status === "PENDING").length,
    failedCount: events.filter((event) => event.status === "FAILED").length,
    deadCount: events.filter((event) => event.status === "DEAD").length,
    dueCount: events.filter(
      (event) =>
        (event.status === "PENDING" || event.status === "FAILED") &&
        new Date(event.nextAttemptAt).getTime() <= now,
    ).length,
  };
}

function mapNotificationEvent(row: NotificationEventRow): AdminNotificationEvent {
  return {
    id: row.id,
    channel: row.channel,
    provider: row.provider,
    type: row.type,
    status: row.status,
    recipient: row.recipient,
    subject: row.subject,
    payload: row.payload ?? {},
    attempts: row.attempts,
    nextAttemptAt: row.next_attempt_at,
    sentAt: row.sent_at,
    providerError: row.provider_error,
    providerMessageId: row.provider_message_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function getFallbackNotificationEvents(): AdminNotificationEvent[] {
  const now = new Date();

  return [
    {
      id: "40000000-0000-0000-0000-000000000001",
      channel: "email",
      provider: "resend",
      type: "REFUND_REQUESTED",
      status: "FAILED",
      recipient: "seller@example.com",
      subject: "[CodeSwap] 환불 요청이 접수되었습니다",
      payload: {
        orderId: "mock-order-toss-membership-starter",
        listingTitle: "TossPayments 멤버십 스타터",
        reason: "SETUP_FAILED",
      },
      attempts: 1,
      nextAttemptAt: new Date(now.getTime() - 60_000).toISOString(),
      sentAt: null,
      providerError: "mock provider timeout",
      providerMessageId: null,
      createdAt: new Date(now.getTime() - 3_600_000).toISOString(),
      updatedAt: new Date(now.getTime() - 1_800_000).toISOString(),
    },
    {
      id: "40000000-0000-0000-0000-000000000002",
      channel: "email",
      provider: "resend",
      type: "SELLER_INQUIRY",
      status: "PENDING",
      recipient: "support@codeswap.local",
      subject: "[CodeSwap 판매자 문의] TossPayments 멤버십 스타터",
      payload: {
        listingId: "toss-membership-starter",
        listingTitle: "TossPayments 멤버십 스타터",
        sellerName: "minho.dev",
        orderId: "mock-order-toss-membership-starter",
        contactEmail: "buyer@example.com",
        accessToken: "mock-access-token",
        message: "구매 전 TossPayments 테스트 계정 준비 범위를 확인하고 싶습니다.",
      },
      attempts: 0,
      nextAttemptAt: new Date(now.getTime() - 30_000).toISOString(),
      sentAt: null,
      providerError: null,
      providerMessageId: null,
      createdAt: new Date(now.getTime() - 1_200_000).toISOString(),
      updatedAt: new Date(now.getTime() - 1_200_000).toISOString(),
    },
  ];
}

function filterNotificationEvents(
  events: AdminNotificationEvent[],
  statusFilter: AdminNotificationStatusFilter,
  typeFilter: AdminNotificationTypeFilter,
) {
  return events.filter((event) => {
    const matchesStatus = statusFilter === "ALL" || event.status === statusFilter;
    const matchesType = typeFilter === "ALL" || event.type === typeFilter;

    return matchesStatus && matchesType;
  });
}
