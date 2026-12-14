import type { NextRequest } from "next/server";
import { PublicKey } from "@solana/web3.js";
import { COMPANY_BY_KEY } from "@/lib/universe";
import { getMarketSnapshot, getSolUsd } from "@/lib/market";
import { swapTransaction } from "@/lib/jupiter-server";
import { findBlinkRoute } from "@/lib/blink";
import { actionError, actionResponse, basketQuery, blinkLegs, optionsResponse, parsePicks, siteOrigin, MAX_BLINK_LEGS } from "@/lib/actions";

const AMOUNTS = [10, 25, 50];

export function OPTIONS() {
  return optionsResponse();
}

/** The Blink card: whose life portfolio it is, and how much to buy. */
export async function GET(req: NextRequest) {
  const origin = siteOrigin(req);
  const p = req.nextUrl.searchParams.get("p") ?? "";
  const picks = parsePicks(p);
  if (!picks.length) return actionError("This link has no companies in it. Build one at " + origin);

  const names = [...picks].sort((a, b) => b.monthly - a.monthly).map((x) => COMPANY_BY_KEY.get(x.key)!.name);
  const shown = names.slice(0, MAX_BLINK_LEGS);
  const icon = `${origin}/api/og?${new URLSearchParams({ p, square: "1" })}`;
  return actionResponse({
    type: "action",
    icon,
    title: `Own the ${picks.length === 1 ? "company" : `${picks.length} companies`} I pay every month`,
    description: `${shown.join(", ")}${names.length > shown.length ? " and more" : ""}. Buy a slice of each as tokenized shares on Solana, split by what I pay. OwnIt picks the cheapest version of every company using CoinGecko data and Jupiter. Pay in SOL; one wallet approval per company.`,
    label: "Own them",
    links: {
      actions: [
        ...AMOUNTS.map((a) => ({ type: "transaction", label: `$${a}`, href: `${origin}/api/actions/portfolio?${basketQuery(p, a, 0)}` })),
        {
          type: "transaction",
          label: "Own them",
          href: `${origin}/api/actions/portfolio?p=${encodeURIComponent(p)}&amount={amount}&step=0`,
          parameters: [{ name: "amount", label: "Amount in USD", type: "number", required: true, min: 2, max: 1000 }],
        },
      ],
    },
  });
}

/** One step of the basket: a SOL → tokenized share swap for the next company. */
export async function POST(req: NextRequest) {
  const origin = siteOrigin(req);
  const sp = req.nextUrl.searchParams;
  const p = sp.get("p") ?? "";
  const amount = Math.min(1000, Math.max(2, Number(sp.get("amount")) || 0));
  const startStep = Math.max(0, Number(sp.get("step")) || 0);

  let account: string;
  try {
    const body = (await req.json()) as { account?: string };
    account = new PublicKey(body.account ?? "").toBase58();
  } catch {
    return actionError("Invalid account");
  }

  const legs = blinkLegs(parsePicks(p), amount);
  if (!legs.length) return actionError("Nothing to buy for this amount. Try a larger amount.");

  const [market, solUsd] = await Promise.all([getMarketSnapshot(), getSolUsd()]);
  if (!solUsd) return actionError("Couldn't get the SOL price right now. Try again in a minute.", 503);

  // Build the first leg from `startStep` that has a route; skip companies that don't.
  for (let step = startStep; step < legs.length; step++) {
    const leg = legs[step];
    const best = await findBlinkRoute(leg.key, leg.usd, market, solUsd);
    if (!best) continue;

    try {
      const transaction = await swapTransaction(best.quote, account);
      const next = step + 1;
      return actionResponse({
        type: "transaction",
        transaction,
        message: `Buying $${leg.usd.toFixed(2)} of ${best.company} (${best.symbol}, ${best.issuer}).`,
        links: { next: { type: "post", href: `${origin}/api/actions/portfolio/next?${basketQuery(p, amount, next)}` } },
      });
    } catch (e) {
      return actionError(`Couldn't build the ${best.company} swap: ${String((e as Error).message || e).slice(0, 120)}`, 502);
    }
  }
  return actionError("None of these companies can be bought on Solana right now (US market hours may apply). Try again later.", 409);
}
