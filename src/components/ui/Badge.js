import { cn } from "@/lib/utils/cn";

const VARIANTS = {
  navy: "bg-navy-100 text-navy-900 border-navy-200/80",
  purple: "bg-purple-100 text-purple-800 border-purple-200/80",
  emerald: "bg-emerald-50 text-emerald-700 border-emerald-200",
  amber: "bg-amber-50 text-amber-800 border-amber-200",
  rose: "bg-rose-50 text-rose-700 border-rose-200",
  neutral: "bg-slate-100 text-slate-700 border-slate-200",
  solidNavy: "bg-navy-900 text-white border-navy-900",
  solidPurple: "bg-purple-700 text-white border-purple-700",
};

export function Badge({ variant = "neutral", className, children }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        VARIANTS[variant] || VARIANTS.neutral,
        className
      )}
    >
      {children}
    </span>
  );
}
