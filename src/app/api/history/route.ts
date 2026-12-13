import type { NextRequest } from "next/server";
import { cg } from "@/lib/coingecko";
import { UNIVERSE } from "@/lib/universe";

const ALLOWED = new Set(UNIVERSE.flatMap((c) => c.versions.map((v) => v.coinId)));

/** Daily USD price history for one tokenized version (max 365 days on Demo). */
export async function GET(req: NextRequest) {
  const coin = req.nextUrl.searchParams.get("coin") ?? "";
  const days = Math.min(365, Math.max(7, Number(req.nextUrl.searchParams.get("days") ?? 365) || 365));
  if (!ALLOWED.has(coin)) return Response.json({ error: "unknown coin" }, { status: 400 });

  try {
    const data = await cg<{ prices: [number, number][] }>(
      `/coins/${coin}/market_chart?vs_currency=usd&days=${days}&interval=daily`,
      6 * 3600,
    );
    return Response.json(
      { coin, prices: data.prices ?? [] },
      { headers: { "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=86400" } },
    );
  } catch (e) {
    return Response.json({ coin, prices: [], error: String(e) }, { status: 502 });
  }
}
