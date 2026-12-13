// The "hard data work": pick which tokenized version of a company to buy,
// split a budget across the companies a person pays, and replay the
// "what if I'd invested this subscription instead" scenario.
import type { Version } from "./universe";
import type { HistoryPoint, VersionMarket } from "./types";

export const MIN_LIQUIDITY_USD = 2_000;

export function liquidity(m?: VersionMarket) {
  return m?.liquidityUsd ?? 0;
}

/** Versions ordered by how easy they are to buy: onchain liquidity, then DEX volume. */
export function rankVersions(versions: Version[], market: Record<string, VersionMarket> | undefined) {
  return [...versions].sort((a, b) => {
    const la = liquidity(market?.[a.mint]);
    const lb = liquidity(market?.[b.mint]);
    if (lb !== la) return lb - la;
    return (market?.[b.mint]?.dexVolume24h ?? 0) - (market?.[a.mint]?.dexVolume24h ?? 0);
  });
}

export function buyableCandidates(versions: Version[], market: Record<string, VersionMarket> | undefined, max = 3) {
  const ranked = rankVersions(versions, market);
  const liquid = ranked.filter((v) => liquidity(market?.[v.mint]) >= MIN_LIQUIDITY_USD && (market?.[v.mint]?.priceUsd ?? 0) > 0);
  return (liquid.length ? liquid : ranked).slice(0, max);
}

export type Pick = { key: string; monthly: number };

/** Smallest buy we send to Jupiter for one company. */
export const MIN_LEG_USD = 1;

/**
 * Split `budget` across picks. "spend" weights by what you pay; free apps get
 * the smallest paid weight. Every company first gets MIN_LEG_USD when the
 * budget allows, so a $120 Starlink bill doesn't squeeze a $3 iCloud plan to cents.
 */
export function allocate(picks: Pick[], budget: number, mode: "spend" | "equal") {
  if (!picks.length) return new Map<string, number>();
  const paid = picks.filter((p) => p.monthly > 0).map((p) => p.monthly);
  const floor = paid.length ? Math.min(...paid) : 1;
  const weights = picks.map((p) => (mode === "equal" ? 1 : p.monthly > 0 ? p.monthly : floor));
  const total = weights.reduce((a, b) => a + b, 0);
  const base = budget >= picks.length * MIN_LEG_USD * 1.5 ? MIN_LEG_USD : 0;
  const pool = budget - base * picks.length;
  // Round each leg to cents, then give the rounding remainder to the largest leg.
  const legs = picks.map((p, i) => ({ key: p.key, usd: base + Math.floor((pool * weights[i] * 100) / total) / 100 }));
  const remainder = Math.round((budget - legs.reduce((a, l) => a + l.usd, 0)) * 100) / 100;
  if (legs.length) {
    const biggest = legs.reduce((a, b) => (b.usd > a.usd ? b : a));
    biggest.usd = Math.round((biggest.usd + remainder) * 100) / 100;
  }
  return new Map(legs.map((l) => [l.key, l.usd]));
}

export type WhatIf = {
  months: number;
  paid: number;
  value: number;
  series: { t: number; paid: number; value: number }[];
};

/**
 * Replays the last `months` months: on each month's first trading day, the
 * monthly subscription money buys the token instead. Uses daily closes.
 */
export function replaySubscription(prices: HistoryPoint[], monthly: number, months = 12): WhatIf | null {
  if (!prices.length || monthly <= 0) return null;
  const sorted = [...prices].sort((a, b) => a[0] - b[0]);
  const last = sorted[sorted.length - 1];
  const buys: HistoryPoint[] = [];
  const seen = new Set<string>();
  for (const p of sorted) {
    const d = new Date(p[0]);
    const k = `${d.getUTCFullYear()}-${d.getUTCMonth()}`;
    if (!seen.has(k) && p[1] > 0) {
      seen.add(k);
      buys.push(p);
    }
  }
  const window = buys.slice(-months);
  if (!window.length) return null;

  let units = 0;
  let paid = 0;
  const series: WhatIf["series"] = [];
  let bi = 0;
  for (const p of sorted) {
    if (p[0] < window[0][0]) continue;
    while (bi < window.length && window[bi][0] <= p[0]) {
      units += monthly / window[bi][1];
      paid += monthly;
      bi++;
    }
    series.push({ t: p[0], paid, value: units * p[1] });
  }
  return { months: window.length, paid, value: units * last[1], series };
}

/** Find brands in any pasted text: bank statements, receipts, App Store emails. */
export function detectBrands(text: string, companies: { key: string; aliases: string[] }[]) {
  const hay = ` ${text.toLowerCase().replace(/[’']/g, "'")} `;
  const found: { key: string; alias: string; index: number }[] = [];
  for (const c of companies) {
    let best: { alias: string; index: number } | null = null;
    for (const alias of c.aliases) {
      const a = alias.toLowerCase();
      const re = new RegExp(`(^|[^a-z0-9])${a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?=$|[^a-z0-9])`, "i");
      const m = re.exec(hay);
      if (m && (!best || m.index < best.index)) best = { alias, index: m.index };
    }
    if (best) found.push({ key: c.key, ...best });
  }
  return found.sort((a, b) => a.index - b.index);
}

export type Money = { amount: number; currency: string };

// Word-bounded codes so "entry", "years" or "term" don't read as currencies.
const CURRENCY_MARKS: [RegExp, string][] = [
  [/r\$|\bbrl\b/i, "brl"],
  [/\$|\busd\b/i, "usd"],
  [/€|\beur\b/i, "eur"],
  [/£|\bgbp\b/i, "gbp"],
  [/₺|\btl\b|\btry\b/i, "try"],
  [/₹|\binr\b/i, "inr"],
  [/₦|\bngn\b/i, "ngn"],
  [/¥|\bjpy\b/i, "jpy"],
  [/₩|\bkrw\b/i, "krw"],
  [/\bmyr\b/i, "myr"],
  [/₱|\bphp\b/i, "php"],
];

/** The currency a whole document is written in, if it says so anywhere. */
export function documentCurrency(text: string): string | null {
  const counts = new Map<string, number>();
  for (const [re, code] of CURRENCY_MARKS) {
    const n = (text.match(new RegExp(re.source, "gi")) ?? []).length;
    if (n) counts.set(code, n);
  }
  // "R$" also contains "$": prefer BRL when it's present.
  if (counts.has("brl")) counts.delete("usd");
  if (!counts.size) return null;
  const best = [...counts].sort((a, b) => b[1] - a[1])[0];
  return best ? best[0] : null;
}

/** "1.299,99" / "1,299.99" / "15.49" / "15,49" → number. */
function parseNumber(raw: string) {
  const s = raw.replace(/\s/g, "");
  const lastDot = s.lastIndexOf(".");
  const lastComma = s.lastIndexOf(",");
  const dec = Math.max(lastDot, lastComma);
  if (dec === -1) return Number(s);
  const int = s.slice(0, dec).replace(/[.,]/g, "");
  return Number(`${int}.${s.slice(dec + 1)}`);
}

function periodFactor(context: string) {
  const c = context.toLowerCase();
  if (/\/\s?(yr|year)|per year|yearly|annual|annually|yıllık|\/\s?yıl/.test(c)) return 1 / 12;
  if (/\/\s?(wk|week)|per week|weekly|haftalık/.test(c)) return 52 / 12;
  return 1;
}

/**
 * The amount on one line. A number with a currency sign next to it wins;
 * otherwise the last number, since statements put the amount at the end and
 * dates such as "03.12" at the start.
 */
function moneyInLine(line: string, fallbackCurrency: string): Money | null {
  const re = /(?<![\d.,])(\d{1,3}(?:[.,\s]\d{3})+[.,]\d{2}|\d{1,5}[.,]\d{2})(?![\d.,]\d)/g;
  const candidates: { amount: number; currency: string | null }[] = [];
  for (const m of line.matchAll(re)) {
    const amount = parseNumber(m[1]);
    if (!(amount > 0 && amount < 50_000)) continue;
    const start = m.index ?? 0;
    const before = line.slice(Math.max(0, start - 4), start);
    const after = line.slice(start + m[1].length, start + m[1].length + 5);
    const mark = CURRENCY_MARKS.find(([r]) => r.test(before) || r.test(after));
    candidates.push({ amount, currency: mark ? mark[1] : null });
  }
  if (!candidates.length) return null;
  const pick = candidates.find((c) => c.currency) ?? candidates[candidates.length - 1];
  return { amount: Math.round(pick.amount * periodFactor(line) * 100) / 100, currency: pick.currency ?? fallbackCurrency };
}

/**
 * Finds the money amount that belongs to a brand: on the same line as the
 * brand ("NETFLIX.COM 15.49"), or on one of the next two lines, which is how
 * subscription screens lay it out ("Spotify Premium" / "$11.99/month").
 * Yearly and weekly prices are turned into a monthly amount.
 */
export function moneyNear(text: string, alias: string): Money | null {
  const lines = text.split(/\r?\n/);
  const fallback = documentCurrency(text) ?? "usd";
  const a = alias.toLowerCase();
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].toLowerCase().includes(a)) continue;
    for (let j = i; j <= Math.min(lines.length - 1, i + 2); j++) {
      const found = moneyInLine(lines[j], fallback);
      if (found) return found;
    }
  }
  return null;
}

/** Back-compat helper: the amount only. */
export function amountNear(text: string, alias: string): number | null {
  return moneyNear(text, alias)?.amount ?? null;
}
