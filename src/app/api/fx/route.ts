import { connection } from "next/server";
import { cg } from "@/lib/coingecko";
import { CURRENCIES } from "@/lib/format";

/** USD -> local currency rates, from CoinGecko's USDC price in each fiat. */
export async function GET() {
  await connection();
  try {
    const data = await cg<{ "usd-coin": Record<string, number>; solana?: { usd?: number } }>(
      `/simple/price?ids=usd-coin,solana&vs_currencies=${CURRENCIES.join(",")}`,
      600,
    );
    const usdc = data["usd-coin"] ?? {};
    const base = usdc.usd || 1;
    const rates: Record<string, number> = {};
    for (const c of CURRENCIES) if (usdc[c]) rates[c] = usdc[c] / base;
    return Response.json(
      { rates, solUsd: data.solana?.usd ?? null },
      { headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=86400" } },
    );
  } catch {
    return Response.json({ rates: { usd: 1 }, solUsd: null });
  }
}
