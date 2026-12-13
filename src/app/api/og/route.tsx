import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { COMPANY_BY_KEY, UNIVERSE } from "@/lib/universe";

/** Share card. With ?p=netflix:18,openai:20 it shows that person's life portfolio. */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams.get("p");
  const picked = (p ? p.split(",").map((s) => s.split(":")[0]) : ["openai", "netflix", "apple", "spacex", "anthropic", "starbucks", "tesla", "spotify"])
    .map((k) => COMPANY_BY_KEY.get(k))
    .filter((c): c is (typeof UNIVERSE)[number] => Boolean(c))
    .slice(0, 8);
  const personal = Boolean(p);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#f6f4ef", padding: 64, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 34, fontWeight: 800, color: "#111114" }}>
          <div style={{ width: 36, height: 36, borderRadius: 18, background: "#111114", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ width: 14, height: 14, borderRadius: 7, background: "#d8ff3c" }} />
          </div>
          ownit
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: personal ? 64 : 76, fontWeight: 800, color: "#111114", lineHeight: 1, letterSpacing: -2 }}>
            {personal ? `I own ${picked.length} companies I pay every month.` : "You pay them every month."}
          </div>
          <div style={{ display: "flex", marginTop: 14 }}>
            <div style={{ fontSize: personal ? 40 : 76, fontWeight: 800, color: "#111114", background: "#d8ff3c", padding: "0 12px", letterSpacing: -2 }}>
              {personal ? "Tokenized shares, on Solana." : "Now own them."}
            </div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: 14 }}>
            {picked.map((c) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={c.key} src={c.image} width={72} height={72} style={{ borderRadius: 36, border: "3px solid #ffffff", background: "#fff" }} alt="" />
            ))}
          </div>
          <div style={{ fontSize: 22, color: "#6e6d75" }}>Data by CoinGecko API · Swaps by Jupiter</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
