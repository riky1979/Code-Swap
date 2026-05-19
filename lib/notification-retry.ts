import type { EmailNotification } from "@/lib/notifications";

export type RetryNotificationType = EmailNotification["type"];
export type RetryNotificationStatus = "SENT" | "FAILED" | "DEAD";

export type SellerInquiryNotificationUpdate = {
  notification_status: RetryNotificationStatus;
  notification_provider_message_id: string | null;
  provider_error: string | null;
};

export function shouldSyncSellerInquiryNotification(type: RetryNotificationType) {
  return type === "SELLER_INQUIRY";
}

export function createSellerInquiryNotificationUpdate({
  providerError,
  providerMessageId,
  status,
}: {
  providerError: string | null;
  providerMessageId: string | null;
  status: RetryNotificationStatus;
}): SellerInquiryNotificationUpdate {
  return {
    notification_status: status,
    notification_provider_message_id: providerMessageId,
    provider_error: providerError,
  };
}
