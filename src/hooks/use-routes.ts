"use client";

import { useEffect, useMemo, useState } from "react";
import { COMPANY_BY_KEY, type Version } from "@/lib/universe";
import { buyableCandidates } from "@/lib/engine";
import { mapLimit, orderCostPct, ultraOrder, USDC_MINT } from "@/lib/jupiter";
import type { MarketSnapshot, UltraOrder } from "@/lib/types";

export type Tried = { version: Version; ok: boolean; costPct: number | null; outTokens?: number; error?: string };
export type RouteState = {
  status: "loading" | "ok" | "none" | "skip";
  usd: number;
  /** Why nothing is buyable: US market hours for RFQ-only tokens, or no liquidity at all. */
  reason?: "market-closed" | "no-route";
  best?: { version: Version; order: UltraOrder; costPct: number | null; outTokens: number };
  tried: Tried[];
};

const quoteCache = new Map<string, { at: number; p: Promise<UltraOrder> }>();

export function quoteOnce(inputMint: string, outputMint: string, amount: string) {
  const k = `${inputMint}:${outputMint}:${amount}`;
  const hit = quoteCache.get(k);
  if (hit && Date.now() - hit.at < 45_000) return hit.p;
  const p = ultraOrder({ inputMint, outputMint, amount });
  p.catch(() => quoteCache.delete(k));
  quoteCache.set(k, { at: Date.now(), p });
  return p;
}

export function inputAmount(usd: number, inputMint: string, solUsd: number | null) {
  if (inputMint === USDC_MINT) return String(Math.round(usd * 1e6));
  if (!solUsd) return null;
  return String(Math.round((usd / solUsd) * 1e9));
}

async function tryVersion(v: Version, inputMint: string, amount: string, uiMultiplier = 1): Promise<Tried & { order?: UltraOrder }> {
  try {
    const order = await quoteOnce(inputMint, v.mint, amount);
    // Shares as the wallet will show them (Token-2022 scaled UI amount).
    const outTokens = (Number(order.outAmount) / 10 ** v.decimals) * uiMultiplier;
    if (!(outTokens > 0)) return { version: v, ok: false, costPct: null, error: "No route" };
    return { version: v, ok: true, costPct: orderCostPct(order), outTokens, order };
  } catch (e) {
    return { version: v, ok: false, costPct: null, error: friendlyError(e) };
  }
}

export const MARKET_CLOSED = "US market closed";

export function friendlyError(e: unknown) {
  const msg = String((e as Error)?.message || e);
  if (/market hours/i.test(msg)) return MARKET_CLOSED;
  if (/not tradable/i.test(msg)) return "Not tradable on Solana DEXs";
  if (/no route|failed to get quotes/i.test(msg)) return "No route on Jupiter";
  return msg.length > 60 ? "Unavailable right now" : msg;
}

/** Finds the cheapest buyable version for one company and amount. */
export async function findBest(companyKey: string, usd: number, market: MarketSnapshot | null, inputMint: string, solUsd: number | null): Promise<RouteState> {
  const company = COMPANY_BY_KEY.get(companyKey);
  if (!company) return { status: "none", usd, tried: [] };
  if (usd < 1) return { status: "skip", usd, tried: [] };
  const amount = inputAmount(usd, inputMint, solUsd);
  if (!amount) return { status: "loading", usd, tried: [] };

  const candidates = buyableCandidates(company.versions, market?.versions, 3);
  const tried: (Tried & { order?: UltraOrder })[] = [];
  // Quote the deepest pool first; only shop around if it is expensive or fails.
  const mult = (v: Version) => market?.versions[v.mint]?.uiMultiplier ?? 1;
  const first = await tryVersion(candidates[0], inputMint, amount, mult(candidates[0]));
  tried.push(first);
  if (!first.ok || (first.costPct ?? 99) > 0.6) {
    // Versions without DEX pools can still be quoted by Jupiter's RFQ makers.
    const rest = company.versions.filter((v) => v.mint !== candidates[0].mint);
    const ordered = [...candidates.slice(1), ...rest.filter((v) => !candidates.includes(v))].slice(0, 4);
    tried.push(...(await mapLimit(ordered, 2, (v) => tryVersion(v, inputMint, amount, mult(v)))));
  }
  const ok = tried.filter((t) => t.ok && t.order);
  if (!ok.length) {
    const closed = tried.some((t) => t.error === MARKET_CLOSED);
    return { status: "none", usd, tried, reason: closed ? "market-closed" : "no-route" };
  }
  // Most tokens-worth-of-value per dollar = lowest cost.
  ok.sort((a, b) => (a.costPct ?? 99) - (b.costPct ?? 99));
  const b = ok[0];
  return { status: "ok", usd, best: { version: b.version, order: b.order!, costPct: b.costPct, outTokens: b.outTokens! }, tried };
}

const legSig = (usd: number, inputMint: string) => `${inputMint}:${usd.toFixed(2)}`;

export function useRoutes(legs: { key: string; usd: number }[], market: MarketSnapshot | null, inputMint: string, solUsd: number | null) {
  // Results are stored with the amount and pay token they were quoted for;
  // anything quoted for different inputs reads as "loading" until refreshed.
  const [results, setResults] = useState<Record<string, RouteState & { sig: string }>>({});
  const sig = legs.map((l) => `${l.key}:${l.usd.toFixed(2)}`).join("|");
  const ready = Boolean(market);

  useEffect(() => {
    if (!ready) return;
    let alive = true;
    mapLimit(legs, 2, async (l) => {
      const r = await findBest(l.key, l.usd, market, inputMint, solUsd);
      if (alive) setResults((prev) => ({ ...prev, [l.key]: { ...r, sig: legSig(l.usd, inputMint) } }));
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, ready, inputMint, solUsd]);

  return useMemo(() => {
    const out: Record<string, RouteState> = {};
    for (const l of legs) {
      const r = results[l.key];
      out[l.key] = r && r.sig === legSig(l.usd, inputMint) ? r : { status: "loading", usd: l.usd, tried: r?.tried ?? [] };
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [results, sig, inputMint]);
}
