import { cn } from "@/lib/utils/cn";

export function Card({ className, children, ...props }) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-white shadow-[var(--shadow-card)] transition-shadow duration-200",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ title, description, action, className, children }) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 border-b border-border/80 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6",
        className
      )}
    >
      <div className="min-w-0">
        {title && (
          <h2 className="text-base font-bold tracking-tight text-navy-900">
            {title}
          </h2>
        )}
        {description && (
          <p className="mt-0.5 text-xs text-ink-muted">{description}</p>
        )}
        {children}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function CardContent({ className, children }) {
  return <div className={cn("p-5 sm:p-6", className)}>{children}</div>;
}
