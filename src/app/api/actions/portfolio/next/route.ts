import type { NextRequest } from "next/server";
import { COMPANY_BY_KEY } from "@/lib/universe";
import { getMarketSnapshot, getSolUsd } from "@/lib/market";
import { findBlinkRoute } from "@/lib/blink";
import { actionResponse, basketQuery, blinkLegs, optionsResponse, parsePicks, siteOrigin } from "@/lib/actions";

export function OPTIONS() {
  return optionsResponse();
}

/**
 * Called by the Blink client after each swap confirms (action chaining).
 * Returns the button for the next company that can be bought right now,
 * or the "you own them" card when the basket is done.
 */
export async function POST(req: NextRequest) {
  const origin = siteOrigin(req);
  const sp = req.nextUrl.searchParams;
  const p = sp.get("p") ?? "";
  const amount = Math.min(1000, Math.max(2, Number(sp.get("amount")) || 0));
  const from = Math.max(0, Number(sp.get("step")) || 0);
  const legs = blinkLegs(parsePicks(p), amount);
  const icon = `${origin}/api/og?${new URLSearchParams({ p, square: "1" })}`;
  const bought = legs.slice(0, from).map((l) => COMPANY_BY_KEY.get(l.key)!.name);

  // Find the next company that trades right now; note the ones that don't.
  const skipped: string[] = [];
  let step = from;
  if (step < legs.length) {
    const [market, solUsd] = await Promise.all([getMarketSnapshot(), getSolUsd()]);
    for (; step < legs.length; step++) {
      const route = solUsd ? await findBlinkRoute(legs[step].key, legs[step].usd, market, solUsd) : null;
      if (route) break;
      skipped.push(COMPANY_BY_KEY.get(legs[step].key)!.name);
    }
  }
  const skippedNote = skipped.length ? ` ${skipped.join(", ")} ${skipped.length === 1 ? "isn't" : "aren't"} tradable right now (US market hours), so ${skipped.length === 1 ? "it was" : "they were"} skipped.` : "";

  if (step >= legs.length) {
    return actionResponse({
      type: "completed",
      icon,
      title: "You own them now",
      description: `Tokenized shares of ${bought.join(", ") || "these companies"} are in your wallet.${skippedNote} See them grouped by company at ${origin}/portfolio, or build your own life portfolio at ${origin}.`,
      label: "Done",
    });
  }

  const leg = legs[step];
  const company = COMPANY_BY_KEY.get(leg.key)!;
  return actionResponse({
    type: "action",
    icon,
    title: `${from} of ${legs.length} owned. Next: ${company.name}`,
    description: `${company.uses}. Buy $${leg.usd.toFixed(2)} of ${company.name} as a tokenized share on Solana.${skippedNote}`,
    label: `Buy ${company.name}`,
    links: {
      actions: [{ type: "transaction", label: `Buy ${company.name} · $${leg.usd.toFixed(2)}`, href: `${origin}/api/actions/portfolio?${basketQuery(p, amount, step)}` }],
    },
  });
}
