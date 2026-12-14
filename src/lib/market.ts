// Server-side market snapshot shared by /api/market and the Blink actions.
import "server-only";
import { cg, chunk, MULTI_LIMIT, CG_MODE } from "./coingecko";
import { UNIVERSE, ALL_MINTS } from "./universe";
import type { MarketSnapshot, VersionMarket } from "./types";

type MarketRow = {
  id: string;
  current_price: number | null;
  price_change_percentage_24h: number | null;
  total_volume: number | null;
  market_cap: number | null;
};

type MultiToken = {
  attributes: {
    address: string;
    price_usd: string | null;
    total_reserve_in_usd: string | null;
    volume_usd?: { h24?: string | null };
    market_cap_usd: string | null;
  };
};

const num = (v: unknown) => {
  const n = typeof v === "string" ? Number(v) : typeof v === "number" ? v : NaN;
  return Number.isFinite(n) ? n : null;
};

const RPC = process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com";
let multiplierCache: { at: number; value: Map<string, number> } | null = null;

/**
 * Token-2022 "scaled UI amount" multipliers. xStocks and PreStocks use them
 * for stock splits and corporate actions (NFLXx is ×10 since Netflix's 10:1
 * split), so wallet balances are scaled while DEX pool prices are not.
 */
async function getUiMultipliers(mints: string[]): Promise<Map<string, number>> {
  if (multiplierCache && Date.now() - multiplierCache.at < 3600_000) return multiplierCache.value;
  const out = new Map<string, number>();
  const now = Date.now() / 1000;
  try {
    for (const batch of chunk(mints, 100)) {
      const res = await fetch(RPC, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getMultipleAccounts", params: [batch, { encoding: "jsonParsed" }] }),
        cache: "no-store",
      });
      const json = (await res.json()) as {
        result?: { value: ({ data?: { parsed?: { info?: { extensions?: { extension: string; state?: Record<string, unknown> }[] } } } } | null)[] };
      };
      json.result?.value.forEach((acc, i) => {
        const ext = acc?.data?.parsed?.info?.extensions?.find((e) => e.extension === "scaledUiAmountConfig")?.state;
        if (!ext) return;
        const effective = Number(ext.newMultiplierEffectiveTimestamp ?? 0);
        const m = Number(now >= effective ? ext.newMultiplier : ext.multiplier);
        if (Number.isFinite(m) && m > 0) out.set(batch[i], m);
      });
    }
    multiplierCache = { at: Date.now(), value: out };
  } catch {
    // Without multipliers, fall back to CoinGecko's per-share market price only.
  }
  return out;
}

export async function getMarketSnapshot(): Promise<MarketSnapshot> {
  const versions = UNIVERSE.flatMap((c) => c.versions);
  const ids = versions.map((v) => v.coinId);

  const [marketRows, onchain, multipliers] = await Promise.all([
    Promise.all(
      chunk(ids, 250).map((batch) =>
        cg<MarketRow[]>(`/coins/markets?vs_currency=usd&ids=${batch.join(",")}&per_page=250&price_change_percentage=24h`, 120).catch(
          () => [] as MarketRow[],
        ),
      ),
    ).then((r) => r.flat()),
    Promise.all(
      chunk(ALL_MINTS, MULTI_LIMIT).map((batch) =>
        cg<{ data: MultiToken[] }>(`/onchain/networks/solana/tokens/multi/${batch.join(",")}`, 600).catch(() => ({ data: [] as MultiToken[] })),
      ),
    ).then((r) => r.flatMap((x) => x.data ?? [])),
    getUiMultipliers(ALL_MINTS),
  ]);

  const byId = new Map(marketRows.map((r) => [r.id, r]));
  const byMint = new Map(onchain.map((t) => [t.attributes.address, t.attributes]));

  const out: Record<string, VersionMarket> = {};
  for (const v of versions) {
    const m = byId.get(v.coinId);
    const o = byMint.get(v.mint);
    const multiplier = multipliers.get(v.mint) ?? 1;
    // Per-share (scaled) price: CoinGecko's market price, or the onchain pool
    // price (per unscaled token) divided by the mint's UI multiplier.
    const onchainPerShare = num(o?.price_usd) !== null ? num(o?.price_usd)! / multiplier : null;
    out[v.mint] = {
      uiMultiplier: multiplier,
      priceUsd: num(m?.current_price) ?? onchainPerShare,
      change24h: num(m?.price_change_percentage_24h),
      volume24h: num(m?.total_volume),
      marketCap: num(m?.market_cap) ?? num(o?.market_cap_usd),
      liquidityUsd: num(o?.total_reserve_in_usd),
      dexVolume24h: num(o?.volume_usd?.h24),
    };
  }
  return { updatedAt: new Date().toISOString(), source: CG_MODE, versions: out };
}

/** SOL/USD from CoinGecko, cached for 10 minutes. */
export async function getSolUsd(): Promise<number | null> {
  try {
    const data = await cg<{ solana?: { usd?: number } }>(`/simple/price?ids=solana&vs_currencies=usd`, 600);
    return data.solana?.usd ?? null;
  } catch {
    return null;
  }
}
