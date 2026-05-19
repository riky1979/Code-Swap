type OrderStatusBadgeProps = {
  status: string;
};

const orderStatusLabels: Record<string, string> = {
  PENDING: "결제 대기",
  PAID: "결제 완료",
  DELIVERED: "자료 제공",
  REFUND_REQUESTED: "환불 요청",
  REFUNDED: "환불 완료",
  CANCELLED: "결제 취소",
};

export function OrderStatusBadge({ status }: OrderStatusBadgeProps) {
  return (
    <span className={`status-badge ${getOrderStatusTone(status)}`}>
      {orderStatusLabels[status] ?? status}
    </span>
  );
}

function getOrderStatusTone(status: string) {
  if (status === "DELIVERED" || status === "PAID") {
    return "success";
  }

  if (status === "REFUNDED" || status === "CANCELLED") {
    return "danger";
  }

  return "warning";
}
