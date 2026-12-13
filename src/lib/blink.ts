// Picks and quotes the version a Blink step buys for one company.
import "server-only";
import { COMPANY_BY_KEY } from "./universe";
import { SOL_MINT } from "./jupiter";
import { swapQuote, type SwapQuote } from "./jupiter-server";
import { candidatesFor } from "./actions";
import type { MarketSnapshot } from "./types";

export type BlinkRoute = { quote: SwapQuote; impact: number; symbol: string; issuer: string; company: string };

/** Cheapest SOL → tokenized-share route for `usd` of a company, or null if none trades right now. */
export async function findBlinkRoute(key: string, usd: number, market: MarketSnapshot, solUsd: number): Promise<BlinkRoute | null> {
  const lamports = String(Math.round((usd / solUsd) * 1e9));
  let best: BlinkRoute | null = null;
  for (const v of candidatesFor(key, market)) {
    try {
      const quote = await swapQuote(SOL_MINT, v.mint, lamports);
      const impact = Math.abs(Number(quote.priceImpactPct) * 100);
      if (!best || impact < best.impact) best = { quote, impact, symbol: v.symbol, issuer: v.issuerLabel, company: COMPANY_BY_KEY.get(key)!.name };
      if (impact < 0.6) break;
    } catch {
      // try the next version
    }
  }
  return best;
}
