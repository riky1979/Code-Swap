import { AlertCircle, CheckCircle2, Clock3, Info } from "lucide-react";
import { ReactNode } from "react";

type ResultToastStatus = "idle" | "pending" | "success" | "error";

type ResultToastProps = {
  status: ResultToastStatus;
  title: string;
  children: ReactNode;
};

const iconByStatus = {
  idle: Info,
  pending: Clock3,
  success: CheckCircle2,
  error: AlertCircle,
} satisfies Record<ResultToastStatus, typeof Info>;

export function ResultToast({ status, title, children }: ResultToastProps) {
  const Icon = iconByStatus[status];

  return (
    <div className={`result-toast ${status}`} role={status === "error" ? "alert" : "status"}>
      <Icon size={18} />
      <div>
        <strong>{title}</strong>
        <p>{children}</p>
      </div>
    </div>
  );
}
