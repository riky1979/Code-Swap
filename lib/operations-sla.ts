const millisecondsPerDay = 24 * 60 * 60 * 1000;
const settlementHoldDays = 7;

export type OperationalSlaStatus = {
  elapsedBusinessDays: number;
  isDueSoon: boolean;
  isOverdue: boolean;
  label: string;
  targetBusinessDays: number;
};

export type SettlementHoldReason =
  | "REFUNDED"
  | "CANCELLED"
  | "OPEN_REFUND"
  | "NOT_DELIVERED"
  | "MISSING_DELIVERED_AT"
  | "D7_HOLD";

export type SettlementRuleInput = {
  cutoffDate: Date;
  deliveredAt: string | null;
  paymentStatus: string;
  refundStatuses?: string[];
};

export function getBusinessDaysElapsed(startIso: string, now = new Date()) {
  const start = new Date(startIso);

  if (Number.isNaN(start.getTime()) || Number.isNaN(now.getTime()) || now <= start) {
    return 0;
  }

  const startDay = startOfUtcDay(start);
  const endDay = startOfUtcDay(now);
  let elapsed = 0;

  for (
    let cursor = new Date(startDay.getTime() + millisecondsPerDay);
    cursor <= endDay;
    cursor = new Date(cursor.getTime() + millisecondsPerDay)
  ) {
    if (isUtcWeekday(cursor)) {
      elapsed += 1;
    }
  }

  return elapsed;
}

export function getRefundOperationalSla(
  status: string,
  requestedAt: string,
  now = new Date(),
): OperationalSlaStatus {
  const targetBusinessDays = status === "REVIEWING" ? 3 : 1;
  const elapsedBusinessDays = getBusinessDaysElapsed(requestedAt, now);
  const isOpen = status === "REQUESTED" || status === "REVIEWING";

  return {
    elapsedBusinessDays,
    isDueSoon: isOpen && elapsedBusinessDays === targetBusinessDays,
    isOverdue: isOpen && elapsedBusinessDays > targetBusinessDays,
    label: status === "REVIEWING" ? "결정 SLA" : "1차 확인 SLA",
    targetBusinessDays,
  };
}

export function getSellerInquiryOperationalSla(
  status: string,
  createdAt: string,
  now = new Date(),
): OperationalSlaStatus {
  const targetBusinessDays = 2;
  const elapsedBusinessDays = getBusinessDaysElapsed(createdAt, now);
  const isOpen = status === "OPEN";

  return {
    elapsedBusinessDays,
    isDueSoon: isOpen && elapsedBusinessDays === targetBusinessDays,
    isOverdue: isOpen && elapsedBusinessDays > targetBusinessDays,
    label: "응답 SLA",
    targetBusinessDays,
  };
}

export function parseSettlementCutoff(value?: string, now = new Date()) {
  if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T23:59:59.999Z`);
  }

  return now;
}

export function formatSettlementDateInput(date: Date) {
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}

export function getSettlementEligibleAt(deliveredAt: string | null) {
  if (!deliveredAt) {
    return null;
  }

  const deliveredDate = new Date(deliveredAt);

  if (Number.isNaN(deliveredDate.getTime())) {
    return null;
  }

  return new Date(deliveredDate.getTime() + settlementHoldDays * millisecondsPerDay);
}

export function getSettlementHoldReason({
  cutoffDate,
  deliveredAt,
  paymentStatus,
  refundStatuses = [],
}: SettlementRuleInput): SettlementHoldReason | null {
  if (paymentStatus === "REFUNDED") {
    return "REFUNDED";
  }

  if (paymentStatus === "CANCELLED") {
    return "CANCELLED";
  }

  if (paymentStatus === "REFUND_REQUESTED" || refundStatuses.some(isOpenRefundStatus)) {
    return "OPEN_REFUND";
  }

  if (paymentStatus !== "DELIVERED") {
    return "NOT_DELIVERED";
  }

  const eligibleAt = getSettlementEligibleAt(deliveredAt);

  if (!eligibleAt) {
    return "MISSING_DELIVERED_AT";
  }

  return eligibleAt > cutoffDate ? "D7_HOLD" : null;
}

export function getPayoutAmountKrw(grossAmountKrw: number, platformFeeKrw = 0) {
  return Math.max(0, grossAmountKrw - platformFeeKrw);
}

export function getNextManualSettlementDate(cutoffDate: Date) {
  const year = cutoffDate.getUTCFullYear();
  const month = cutoffDate.getUTCMonth();
  const day = cutoffDate.getUTCDate();
  const candidate = day <= 10
    ? new Date(Date.UTC(year, month, 10))
    : day <= 25
      ? new Date(Date.UTC(year, month, 25))
      : new Date(Date.UTC(year, month + 1, 10));

  return moveToNextUtcWeekday(candidate);
}

function startOfUtcDay(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function isUtcWeekday(date: Date) {
  const day = date.getUTCDay();
  return day !== 0 && day !== 6;
}

function isOpenRefundStatus(status: string) {
  return status === "REQUESTED" || status === "REVIEWING";
}

function moveToNextUtcWeekday(date: Date) {
  const nextDate = new Date(date);

  while (!isUtcWeekday(nextDate)) {
    nextDate.setUTCDate(nextDate.getUTCDate() + 1);
  }

  return nextDate;
}
