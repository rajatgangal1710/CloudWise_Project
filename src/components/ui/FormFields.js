import { cn } from "@/lib/utils/cn";

export function SliderInput({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  suffix = "",
  hint,
  className,
}) {
  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-semibold text-navy-900">{label}</label>
        <div className="flex items-center gap-1 rounded-lg border border-border bg-surface px-2 py-0.5">
          <input
            type="number"
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={(e) => {
              const num = Number(e.target.value);
              if (Number.isFinite(num)) onChange(num);
            }}
            className="w-16 bg-transparent text-right text-xs font-bold text-navy-900 focus:outline-none"
          />
          {suffix && <span className="text-[11px] font-medium text-ink-muted">{suffix}</span>}
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={Math.min(max, Math.max(min, Number(value) || min))}
        onChange={(e) => onChange(Number(e.target.value))}
        className="cw-slider w-full cursor-pointer"
      />
      {hint && <p className="text-[11px] text-ink-muted">{hint}</p>}
    </div>
  );
}

export function SelectField({ label, value, onChange, options, hint, className }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      {label && <label className="block text-xs font-semibold text-navy-900">{label}</label>}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-border bg-white px-3 py-2 text-sm text-navy-900 transition focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {hint && <p className="text-[11px] text-ink-muted">{hint}</p>}
    </div>
  );
}

export function TextField({ label, value, onChange, type = "text", placeholder, hint, className, ...props }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      {label && <label className="block text-xs font-semibold text-navy-900">{label}</label>}
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-border bg-white px-3 py-2 text-sm text-navy-900 placeholder:text-slate-400 transition focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
        {...props}
      />
      {hint && <p className="text-[11px] text-ink-muted">{hint}</p>}
    </div>
  );
}
