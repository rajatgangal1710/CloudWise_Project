import { Loader2 } from "lucide-react";

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-12 text-center">
      {Icon && (
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-50 text-purple-700">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <h3 className="text-base font-bold text-navy-900">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-md text-sm text-ink-muted">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function LoadingState({ label = "Loading data..." }) {
  return (
    <div className="flex items-center justify-center gap-2.5 rounded-2xl border border-border bg-white py-12 text-sm font-medium text-ink-muted">
      <Loader2 className="h-4.5 w-4.5 animate-spin text-purple-600" />
      <span>{label}</span>
    </div>
  );
}
