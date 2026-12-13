import { connection } from "next/server";
import { cg, chunk, MULTI_LIMIT, CG_MODE } from "@/lib/coingecko";
import { UNIVERSE, ALL_MINTS } from "@/lib/universe";
import type { MarketSnapshot, VersionMarket } from "@/lib/types";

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
    fdv_usd: string | null;
  };
};

const num = (v: unknown) => {
  const n = typeof v === "string" ? Number(v) : typeof v === "number" ? v : NaN;
  return Number.isFinite(n) ? n : null;
};

export async function GET() {
  await connection();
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
    const onchainPrice = num(o?.price_usd);
    out[v.mint] = {
      priceUsd: onchainPrice ?? num(m?.current_price),
      change24h: num(m?.price_change_percentage_24h),
      volume24h: num(m?.total_volume),
      marketCap: num(m?.market_cap) ?? num(o?.market_cap_usd),
      liquidityUsd: num(o?.total_reserve_in_usd),
      dexVolume24h: num(o?.volume_usd?.h24),
    };
  }

  const body: MarketSnapshot = { updatedAt: new Date().toISOString(), source: CG_MODE, versions: out };
  return Response.json(body, {
    headers: { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=600" },
  });
}
