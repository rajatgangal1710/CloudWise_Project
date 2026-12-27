import { AlertCircle, CheckCircle2, Info, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils/cn";

const ALERT_STYLES = {
  info: {
    box: "border-navy-200 bg-navy-50 text-navy-900",
    icon: Info,
    iconColor: "text-navy-700",
  },
  purple: {
    box: "border-purple-200 bg-purple-50 text-purple-900",
    icon: Info,
    iconColor: "text-purple-700",
  },
  success: {
    box: "border-emerald-200 bg-emerald-50 text-emerald-900",
    icon: CheckCircle2,
    iconColor: "text-emerald-600",
  },
  warning: {
    box: "border-amber-200 bg-amber-50 text-amber-900",
    icon: AlertTriangle,
    iconColor: "text-amber-600",
  },
  error: {
    box: "border-rose-200 bg-rose-50 text-rose-900",
    icon: AlertCircle,
    iconColor: "text-rose-600",
  },
};

export function Alert({ variant = "info", title, action, children, className }) {
  const style = ALERT_STYLES[variant] || ALERT_STYLES.info;
  const Icon = style.icon;
  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-2xl border px-4 py-3.5 text-sm sm:flex-row sm:items-center sm:justify-between",
        style.box,
        className
      )}
    >
      <div className="flex items-start gap-3">
        <Icon className={cn("mt-0.5 h-4.5 w-4.5 shrink-0", style.iconColor)} />
        <div className="min-w-0">
          {title && <p className="font-semibold">{title}</p>}
          {children && <div className={cn("text-xs opacity-90", title && "mt-0.5")}>{children}</div>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
