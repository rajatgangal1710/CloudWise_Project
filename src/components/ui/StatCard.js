import { cn } from "@/lib/utils/cn";

const TONES = {
  navy: "bg-navy-100 text-navy-900",
  purple: "bg-purple-100 text-purple-700",
  emerald: "bg-emerald-100 text-emerald-700",
  amber: "bg-amber-100 text-amber-700",
  rose: "bg-rose-100 text-rose-700",
};

export function StatCard({ label, value, subtext, icon: Icon, tone = "navy", badge, className }) {
  return (
    <div
      className={cn(
        "group rounded-2xl border border-border bg-white p-5 shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-card-hover)]",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
            {label}
          </p>
          <p className="mt-2 truncate text-2xl font-bold tracking-tight text-navy-900">
            {value}
          </p>
        </div>
        {Icon && (
          <div
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105",
              TONES[tone] || TONES.navy
            )}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
      {(subtext || badge) && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
          <span className="truncate">{subtext}</span>
          {badge}
        </div>
      )}
    </div>
  );
}
