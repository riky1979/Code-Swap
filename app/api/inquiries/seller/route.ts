import { NextResponse } from "next/server";
import { sendEmailNotification } from "@/lib/notifications";
import { getSellerContactEmail } from "@/lib/seller-contact";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type SellerInquiryBody = {
  contactEmail?: unknown;
  listingId?: unknown;
  listingTitle?: unknown;
  message?: unknown;
  orderId?: unknown;
  sellerName?: unknown;
};

export async function POST(request: Request) {
  let body: SellerInquiryBody;

  try {
    body = (await request.json()) as SellerInquiryBody;
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const validationError = validateInquiryBody(body);

  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const listingTitle = (body.listingTitle as string).trim();
  const sellerName = (body.sellerName as string).trim();
  const message = (body.message as string).trim();
  const contactEmail = typeof body.contactEmail === "string"
    ? body.contactEmail.trim()
    : "";
  const listingId = typeof body.listingId === "string" && body.listingId.trim()
    ? body.listingId.trim()
    : null;
  const orderId = typeof body.orderId === "string" && body.orderId.trim()
    ? body.orderId.trim()
    : null;
  const notification = await sendEmailNotification({
    type: "SELLER_INQUIRY",
    to: getSellerContactEmail(),
    subject: `[CodeSwap 판매자 문의] ${listingTitle}`,
    metadata: {
      listingId,
      listingTitle,
      sellerName,
      orderId,
      contactEmail: contactEmail || null,
      message,
    },
  });
  const inquiryId = await createSellerInquiry({
    contactEmail: contactEmail || null,
    listingId,
    listingTitle,
    message,
    notification,
    orderId,
    sellerName,
  });

  return NextResponse.json({
    inquiryId: inquiryId ?? notification.id,
    mode: notification.mode,
    notification,
    queuedAt: notification.queuedAt,
  });
}

async function createSellerInquiry({
  contactEmail,
  listingId,
  listingTitle,
  message,
  notification,
  orderId,
  sellerName,
}: {
  contactEmail: string | null;
  listingId: string | null;
  listingTitle: string;
  message: string;
  notification: Awaited<ReturnType<typeof sendEmailNotification>>;
  orderId: string | null;
  sellerName: string;
}) {
  const supabase = createSupabaseAdminClient();

  if (!supabase) {
    return null;
  }

  const listing = await resolveInquiryListing(supabase, listingId, listingTitle);
  const notificationStatus = getNotificationStatus(notification);
  const { data, error } = await supabase
    .from("seller_inquiries")
    .insert({
      id: notification.id,
      listing_id: listing?.id ?? null,
      seller_id: listing?.seller_id ?? null,
      listing_title: listing?.title ?? listingTitle,
      seller_name: sellerName,
      order_id: orderId,
      contact_email: contactEmail,
      message,
      status: "OPEN",
      notification_status: notificationStatus,
      provider_error: notification.providerError ?? null,
      notification_provider_message_id: notification.providerMessageId ?? null,
    })
    .select("id")
    .single();

  if (error) {
    console.warn("[codeswap:seller-inquiry-create-failed]", error.message);
    return null;
  }

  return data?.id as string | undefined;
}

async function resolveInquiryListing(
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
  listingId: string | null,
  listingTitle: string,
) {
  if (listingId) {
    const query = supabase
      .from("listings")
      .select("id, seller_id, title")
      .limit(1);
    const { data, error } = await (
      isUuid(listingId)
        ? query.eq("id", listingId)
        : query.eq("slug", listingId)
    ).maybeSingle();

    if (!error && data) {
      return data as { id: string; seller_id: string; title: string };
    }
  }

  const { data, error } = await supabase
    .from("listings")
    .select("id, seller_id, title")
    .eq("title", listingTitle)
    .limit(1)
    .maybeSingle();

  return !error && data
    ? data as { id: string; seller_id: string; title: string }
    : null;
}

function getNotificationStatus(
  notification: Awaited<ReturnType<typeof sendEmailNotification>>,
) {
  if (notification.providerError) {
    return "PENDING";
  }

  return notification.mode === "resend_email" ? "SENT" : "PENDING";
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    .test(value);
}

function validateInquiryBody(body: SellerInquiryBody) {
  if (typeof body.listingTitle !== "string" || body.listingTitle.trim().length < 2) {
    return "LISTING_TITLE_REQUIRED";
  }

  if (typeof body.sellerName !== "string" || body.sellerName.trim().length < 2) {
    return "SELLER_NAME_REQUIRED";
  }

  if (body.listingId !== undefined && body.listingId !== null && typeof body.listingId !== "string") {
    return "INVALID_LISTING_ID";
  }

  if (typeof body.message !== "string" || body.message.trim().length < 10) {
    return "MESSAGE_TOO_SHORT";
  }

  if (body.message.trim().length > 1000) {
    return "MESSAGE_TOO_LONG";
  }

  if (
    body.contactEmail !== undefined &&
    body.contactEmail !== "" &&
    (typeof body.contactEmail !== "string" || !body.contactEmail.includes("@"))
  ) {
    return "INVALID_CONTACT_EMAIL";
  }

  if (body.orderId !== undefined && body.orderId !== null && typeof body.orderId !== "string") {
    return "INVALID_ORDER_ID";
  }

  return null;
}
