import { cn } from "@/lib/utils/cn";

const STYLES = {
  primary:
    "bg-navy-900 text-white hover:bg-navy-800 focus-visible:ring-navy-600 shadow-sm",
  purple:
    "bg-purple-700 text-white hover:bg-purple-800 focus-visible:ring-purple-500 shadow-sm",
  gradient:
    "bg-gradient-to-r from-navy-900 to-purple-700 text-white hover:opacity-95 focus-visible:ring-purple-500 shadow-sm",
  secondary:
    "bg-white text-navy-900 border border-border hover:bg-navy-50 hover:border-navy-200",
  ghost: "bg-transparent text-ink-muted hover:bg-surface-muted hover:text-navy-900",
  danger:
    "bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 focus-visible:ring-rose-500",
};

const SIZES = {
  sm: "px-3 py-1.5 text-xs rounded-lg gap-1.5",
  md: "px-4 py-2 text-sm rounded-xl gap-2",
  lg: "px-5 py-2.5 text-sm rounded-xl gap-2",
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  type = "button",
  disabled,
  children,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center font-semibold transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-55",
        STYLES[variant] || STYLES.primary,
        SIZES[size] || SIZES.md,
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
