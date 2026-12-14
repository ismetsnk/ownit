// Jupiter Ultra (https://dev.jup.ag/docs/ultra) — called from the browser.
// Ultra quotes, builds the transaction, and lands it once the user signs.
import type { UltraOrder } from "./types";

const ULTRA = "https://lite-api.jup.ag/ultra/v1";
export const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
export const SOL_MINT = "So11111111111111111111111111111111111111112";

export async function ultraOrder(params: {
  inputMint: string;
  outputMint: string;
  amount: string;
  taker?: string;
  signal?: AbortSignal;
}): Promise<UltraOrder> {
  const q = new URLSearchParams({ inputMint: params.inputMint, outputMint: params.outputMint, amount: params.amount });
  if (params.taker) q.set("taker", params.taker);
  const res = await fetch(`${ULTRA}/order?${q}`, { signal: params.signal });
  const json = (await res.json()) as UltraOrder & { error?: string };
  if (!res.ok || json.error) throw new Error(json.error || `Jupiter ${res.status}`);
  return json;
}

export async function ultraExecute(signedTransaction: string, requestId: string) {
  const res = await fetch(`${ULTRA}/execute`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ signedTransaction, requestId }),
  });
  return (await res.json()) as { status: "Success" | "Failed"; signature?: string; error?: string; code?: number };
}

const SWAP = "https://lite-api.jup.ag/swap/v1";

/**
 * A standard Jupiter swap transaction for `user` to sign and send from their
 * wallet (signAndSendTransaction). Wallets treat this as an ordinary swap.
 */
export async function swapTransactionFor(params: { inputMint: string; outputMint: string; amount: string; user: string }) {
  const q = new URLSearchParams({
    inputMint: params.inputMint,
    outputMint: params.outputMint,
    amount: params.amount,
    slippageBps: "150",
    restrictIntermediateTokens: "true",
  });
  const quoteRes = await fetch(`${SWAP}/quote?${q}`);
  const quote = await quoteRes.json();
  if (!quoteRes.ok || quote.error) throw new Error(quote.error || `Jupiter quote ${quoteRes.status}`);
  const swapRes = await fetch(`${SWAP}/swap`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      quoteResponse: quote,
      userPublicKey: params.user,
      wrapAndUnwrapSol: true,
      dynamicComputeUnitLimit: true,
      prioritizationFeeLamports: { priorityLevelWithMaxLamports: { maxLamports: 1_000_000, priorityLevel: "high" } },
    }),
  });
  const swap = await swapRes.json();
  if (!swapRes.ok || !swap.swapTransaction) throw new Error(swap.error || `Jupiter swap ${swapRes.status}`);
  return { transaction: swap.swapTransaction as string, outAmount: quote.outAmount as string };
}

/** Effective cost in percent: how much value is lost between paying and receiving. */
export function orderCostPct(o: UltraOrder) {
  if (typeof o.priceImpact === "number") return Math.abs(o.priceImpact) + (o.feeBps ?? 0) / 100;
  if (o.priceImpactPct) return Math.abs(Number(o.priceImpactPct) * 100) + (o.feeBps ?? 0) / 100;
  return null;
}

/** Simple concurrency limiter so a big basket doesn't hit Jupiter's rate limit. */
export async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T, i: number) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}
