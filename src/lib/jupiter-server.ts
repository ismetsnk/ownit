// Server-side Jupiter Swap API (https://dev.jup.ag/docs/swap). Used by Blinks,
// where the user's wallet signs and sends a standard transaction itself.
import "server-only";

const SWAP_API = "https://lite-api.jup.ag/swap/v1";

export type SwapQuote = {
  inputMint: string;
  outputMint: string;
  inAmount: string;
  outAmount: string;
  priceImpactPct: string;
  routePlan: { swapInfo: { label: string } }[];
};

export async function swapQuote(inputMint: string, outputMint: string, amount: string): Promise<SwapQuote> {
  const q = new URLSearchParams({ inputMint, outputMint, amount, slippageBps: "150", restrictIntermediateTokens: "true" });
  const res = await fetch(`${SWAP_API}/quote?${q}`, { cache: "no-store" });
  const json = await res.json();
  if (!res.ok || json.error) throw new Error(json.error || `Jupiter quote ${res.status}`);
  return json as SwapQuote;
}

/** Builds an unsigned swap transaction (base64) for `user` to sign and send. */
export async function swapTransaction(quote: SwapQuote, user: string): Promise<string> {
  const res = await fetch(`${SWAP_API}/swap`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({
      quoteResponse: quote,
      userPublicKey: user,
      wrapAndUnwrapSol: true,
      dynamicComputeUnitLimit: true,
      prioritizationFeeLamports: { priorityLevelWithMaxLamports: { maxLamports: 1_000_000, priorityLevel: "high" } },
    }),
  });
  const json = await res.json();
  if (!res.ok || !json.swapTransaction) throw new Error(json.error || `Jupiter swap ${res.status}`);
  return json.swapTransaction as string;
}
