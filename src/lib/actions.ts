// Solana Actions / Blinks helpers (https://solana.com/developers/guides/advanced/actions).
import "server-only";
import type { NextRequest } from "next/server";
import { COMPANY_BY_KEY } from "./universe";
import { allocate, buyableCandidates, type Pick } from "./engine";
import type { MarketSnapshot } from "./types";

export const SOLANA_MAINNET = "solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp";

export const ACTIONS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,PUT,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, Content-Encoding, Accept-Encoding, X-Accept-Action-Version, X-Accept-Blockchain-Ids",
  "Access-Control-Expose-Headers": "X-Action-Version, X-Blockchain-Ids",
  "X-Action-Version": "2.4",
  "X-Blockchain-Ids": SOLANA_MAINNET,
};

export function actionResponse(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { ...ACTIONS_HEADERS, "Cache-Control": "no-store" } });
}

export function actionError(message: string, status = 400) {
  return actionResponse({ message }, status);
}

export function optionsResponse() {
  return new Response(null, { status: 204, headers: ACTIONS_HEADERS });
}

export function siteOrigin(req: NextRequest) {
  return (process.env.NEXT_PUBLIC_SITE_URL || req.nextUrl.origin).replace(/\/$/, "");
}

/** "netflix:17.99,openai:20" → picks, ignoring unknown companies. */
export function parsePicks(p: string | null): Pick[] {
  if (!p) return [];
  const out: Pick[] = [];
  for (const part of p.split(",")) {
    const [key, m] = part.split(":");
    if (COMPANY_BY_KEY.has(key) && !out.some((x) => x.key === key)) out.push({ key, monthly: Math.max(0, Number(m) || 0) });
  }
  return out;
}

/** A Blink buys at most this many companies (one signature each). */
export const MAX_BLINK_LEGS = 5;
export const MIN_BLINK_LEG_USD = 1;

/** The companies a Blink buys and how much of each: the biggest monthly spends first. */
export function blinkLegs(picks: Pick[], amountUsd: number) {
  const top = [...picks].sort((a, b) => b.monthly - a.monthly).slice(0, MAX_BLINK_LEGS);
  const alloc = allocate(top, amountUsd, "spend");
  return top.map((p) => ({ key: p.key, usd: alloc.get(p.key) ?? 0 })).filter((l) => l.usd >= MIN_BLINK_LEG_USD);
}

export function candidatesFor(key: string, market: MarketSnapshot) {
  return buyableCandidates(COMPANY_BY_KEY.get(key)!.versions, market.versions, 3);
}

export function basketQuery(p: string, amount: number, step?: number) {
  const q = new URLSearchParams({ p, amount: String(amount) });
  if (step !== undefined) q.set("step", String(step));
  return q.toString();
}
