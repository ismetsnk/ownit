// Share links for a life portfolio: the page link and its Solana Blink.
import { COMPANY_BY_KEY } from "./universe";

export type SharePick = { key: string; monthly: number };

export function pickParam(picks: SharePick[]) {
  return picks.map((s) => `${s.key}:${Math.round(s.monthly * 100) / 100}`).join(",");
}

/** OwnIt page link; Blink-aware clients unfurl it through /actions.json. */
export function pageUrl(origin: string, picks: SharePick[], budget?: number) {
  const q = new URLSearchParams({ p: pickParam(picks) });
  if (budget) q.set("b", String(budget));
  return `${origin}/s?${q}`;
}

export function actionUrl(origin: string, picks: SharePick[]) {
  return `${origin}/api/actions/portfolio?${new URLSearchParams({ p: pickParam(picks) })}`;
}

/**
 * The Blink link. Blink-aware wallets and clients unfurl it through
 * /actions.json; in any browser it opens OwnIt's own Blink page.
 */
export function blinkUrl(origin: string, picks: SharePick[]) {
  return pageUrl(origin, picks);
}

export function tweetIntent(origin: string, picks: SharePick[], owned: boolean) {
  const names = [...picks]
    .sort((a, b) => b.monthly - a.monthly)
    .slice(0, 4)
    .map((p) => COMPANY_BY_KEY.get(p.key)?.name)
    .filter(Boolean);
  const text = owned
    ? `I just became a shareholder in the companies I pay every month: ${names.join(", ")}${picks.length > 4 ? "…" : ""}. Onchain, on Solana.\n\nBuy the same basket right from this post 👇`
    : `These are the companies I pay every month: ${names.join(", ")}${picks.length > 4 ? "…" : ""}. You can own a slice of each on Solana, right from this post 👇`;
  const q = new URLSearchParams({ text: `${text}\n\nBuilt with @coingecko_api data for @superteam #LongTail`, url: blinkUrl(origin, picks) });
  return `https://x.com/intent/post?${q}`;
}
