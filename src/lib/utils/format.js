export function formatCurrency(value, currency = "USD", options = {}) {
  const num = Number(value);
  if (!Number.isFinite(num)) return "$0";
  const locale = currency === "INR" ? "en-IN" : "en-US";
  const maximumFractionDigits = options.decimals ?? (Math.abs(num) >= 1000 ? 0 : 2);
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: options.minDecimals ?? 0,
    maximumFractionDigits,
  }).format(num);
}

export function formatCompactCurrency(value, currency = "USD") {
  const num = Number(value);
  if (!Number.isFinite(num)) return "$0";
  const locale = currency === "INR" ? "en-IN" : "en-US";
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(num);
}

export function formatNumber(value, decimals = 0) {
  const num = Number(value);
  if (!Number.isFinite(num)) return "0";
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: decimals,
  }).format(num);
}

export function formatPercent(value, decimals = 1) {
  const num = Number(value);
  if (!Number.isFinite(num)) return "0%";
  return `${num.toFixed(decimals)}%`;
}

export function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function formatHourLabel(hour) {
  return `${String(hour).padStart(2, "0")}:00`;
}
