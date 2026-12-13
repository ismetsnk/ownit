import { connection } from "next/server";
import { getMarketSnapshot } from "@/lib/market";

export async function GET() {
  await connection();
  const body = await getMarketSnapshot();
  return Response.json(body, {
    headers: { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=600" },
  });
}
