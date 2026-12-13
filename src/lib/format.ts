export const CURRENCIES = ["usd", "eur", "gbp", "try", "inr", "brl", "ngn", "idr", "php", "jpy", "krw", "cad", "aud", "mxn", "vnd", "myr"] as const;
export type Currency = (typeof CURRENCIES)[number];

export function money(usd: number | null | undefined, currency: string = "usd", rate = 1, opts: { compact?: boolean; digits?: number } = {}) {
  if (usd === null || usd === undefined || !Number.isFinite(usd)) return "–";
  const value = usd * rate;
  const abs = Math.abs(value);
  const digits = opts.digits ?? (abs >= 1000 ? 0 : abs >= 1 ? 2 : abs >= 0.01 ? 4 : 6);
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency.toUpperCase(),
      notation: opts.compact && abs >= 10_000 ? "compact" : "standard",
      maximumFractionDigits: opts.compact && abs >= 10_000 ? 1 : digits,
      minimumFractionDigits: opts.compact && abs >= 10_000 ? 0 : Math.min(digits, 2),
    }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency.toUpperCase()}`;
  }
}

export function pct(v: number | null | undefined, digits = 2) {
  if (v === null || v === undefined || !Number.isFinite(v)) return "–";
  return `${v > 0 ? "+" : ""}${v.toFixed(digits)}%`;
}

export function amount(v: number, maxDigits = 6) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: v >= 1 ? 4 : maxDigits }).format(v);
}

export function shortAddr(a: string) {
  return `${a.slice(0, 4)}…${a.slice(-4)}`;
}
