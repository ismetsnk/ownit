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

export async function getMarketSnapshot(): Promise<MarketSnapshot> {
  const versions = UNIVERSE.flatMap((c) => c.versions);
  const ids = versions.map((v) => v.coinId);

  const [marketRows, onchain] = await Promise.all([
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
  ]);

  const byId = new Map(marketRows.map((r) => [r.id, r]));
  const byMint = new Map(onchain.map((t) => [t.attributes.address, t.attributes]));

  const out: Record<string, VersionMarket> = {};
  for (const v of versions) {
    const m = byId.get(v.coinId);
    const o = byMint.get(v.mint);
    out[v.mint] = {
      priceUsd: num(o?.price_usd) ?? num(m?.current_price),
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
