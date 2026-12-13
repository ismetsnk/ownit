import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { COMPANY_BY_KEY, UNIVERSE } from "@/lib/universe";

import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Bricolage Grotesque ExtraBold (SIL Open Font License), bundled in /assets.
let fontPromise: Promise<Buffer | null> | null = null;
function displayFont() {
  fontPromise ??= readFile(join(process.cwd(), "assets/BricolageGrotesque-ExtraBold.ttf")).catch(() => null);
  return fontPromise;
}

/**
 * Share card. With ?p=netflix:18,openai:20 it shows that person's life
 * portfolio; ?square=1 renders the 1:1 version used as the Blink icon.
 */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams.get("p");
  const square = req.nextUrl.searchParams.get("square") === "1";
  const picked = (p ? p.split(",").map((s) => s.split(":")[0]) : ["openai", "netflix", "apple", "spacex", "anthropic", "starbucks", "tesla", "spotify"])
    .map((k) => COMPANY_BY_KEY.get(k))
    .filter((c): c is (typeof UNIVERSE)[number] => Boolean(c))
    .slice(0, square ? 9 : 8);
  const personal = Boolean(p);
  const width = square ? 1080 : 1200;
  const height = square ? 1080 : 630;
  const logo = square ? 96 : 72;
  const font = await displayFont();

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#f6f4ef", padding: square ? 80 : 64, fontFamily: font ? "Display" : "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: square ? 44 : 34, fontWeight: 800, color: "#111114" }}>
          <div style={{ width: square ? 48 : 36, height: square ? 48 : 36, borderRadius: 999, background: "#111114", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ width: square ? 18 : 14, height: square ? 18 : 14, borderRadius: 999, background: "#d8ff3c" }} />
          </div>
          ownit
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: square ? 84 : personal ? 64 : 76, fontWeight: 800, color: "#111114", lineHeight: 1.02, letterSpacing: -2 }}>
            {personal ? `I own ${picked.length === 1 ? "the company" : `${picked.length} companies`} I pay every month.` : "You pay them every month."}
          </div>
          <div style={{ display: "flex", marginTop: 18 }}>
            <div style={{ fontSize: square ? 52 : personal ? 40 : 76, fontWeight: 800, color: "#111114", background: "#d8ff3c", padding: "0 14px", letterSpacing: -1.5 }}>
              {personal ? "Tokenized shares, on Solana." : "Now own them."}
            </div>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: square ? "column" : "row", alignItems: square ? "flex-start" : "center", justifyContent: "space-between", gap: square ? 28 : 0 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
            {picked.map((c) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={c.key} src={c.image} width={logo} height={logo} style={{ borderRadius: 999, border: "3px solid #ffffff", background: "#fff" }} alt="" />
            ))}
          </div>
          <div style={{ fontSize: square ? 26 : 22, color: "#6e6d75", letterSpacing: 0 }}>Data by CoinGecko API · Swaps by Jupiter</div>
        </div>
      </div>
    ),
    { width, height, fonts: font ? [{ name: "Display", data: font, weight: 800, style: "normal" }] : undefined },
  );
}
