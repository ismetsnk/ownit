"use client";

import { useEffect, useState } from "react";
import { X, CheckCircle2, XCircle, ExternalLink } from "lucide-react";
import { COMPANY_BY_KEY, type Version } from "@/lib/universe";
import { rankVersions } from "@/lib/engine";
import { mapLimit, USDC_MINT } from "@/lib/jupiter";
import type { MarketSnapshot } from "@/lib/types";
import { money, shortAddr } from "@/lib/format";
import { quoteOnce, inputAmount, friendlyError, MARKET_CLOSED, type RouteState } from "@/hooks/use-routes";
import { Change, CoinGeckoCredit, CompanyLogo, Pill, Spinner } from "./ui";
import { orderCostPct } from "@/lib/jupiter";

type Check = { state: "loading" } | { state: "ok"; cost: number | null; out: number } | { state: "fail"; reason: string };

export function VersionsDrawer({
  companyKey,
  usd,
  market,
  route,
  currency,
  rate,
  onClose,
}: {
  companyKey: string;
  usd: number;
  market: MarketSnapshot | null;
  route?: RouteState;
  currency: string;
  rate: number;
  onClose: () => void;
}) {
  const company = COMPANY_BY_KEY.get(companyKey)!;
  const versions = rankVersions(company.versions, market?.versions);
  const testUsd = Math.max(usd, 10);
  const [checks, setChecks] = useState<Record<string, Check>>({});

  useEffect(() => {
    let alive = true;
    const amount = inputAmount(testUsd, USDC_MINT, null)!;
    mapLimit(versions, 2, async (v: Version) => {
      if (alive) setChecks((c) => ({ ...c, [v.mint]: { state: "loading" } }));
      try {
        const o = await quoteOnce(USDC_MINT, v.mint, amount);
        const out = (Number(o.outAmount) / 10 ** v.decimals) * (market?.versions[v.mint]?.uiMultiplier ?? 1);
        if (alive) setChecks((c) => ({ ...c, [v.mint]: out > 0 ? { state: "ok", cost: orderCostPct(o), out } : { state: "fail", reason: "No route" } }));
      } catch (e) {
        if (alive) setChecks((c) => ({ ...c, [v.mint]: { state: "fail", reason: friendlyError(e) } }));
      }
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyKey, testUsd]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const chosen = route?.best?.version.mint;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={`Compare ${company.name} versions`}>
      <button className="absolute inset-0 bg-ink/40" onClick={onClose} aria-label="Close" />
      <div className="rise relative flex h-full w-full max-w-xl flex-col overflow-y-auto bg-paper shadow-[var(--shadow-pop)]">
        <div className="sticky top-0 z-10 flex items-center gap-3 border-b border-line bg-paper/95 px-5 py-4 backdrop-blur">
          <CompanyLogo src={company.image} name={company.name} size={40} />
          <div className="flex-1">
            <h3 className="font-display text-xl font-bold">{company.name}</h3>
            <p className="text-xs text-muted">
              {versions.length} tokenized {versions.length === 1 ? "version" : "versions"} on Solana
            </p>
          </div>
          <button onClick={onClose} className="rounded-full p-2 hover:bg-white" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-3 p-5">
          <p className="text-sm text-ink-2">
            The same company is issued as several tokens by different platforms. They trade in different pools, so the price you actually get differs. We test a real{" "}
            <span className="font-semibold">{money(testUsd, currency, rate)}</span> buy on Jupiter for each one and pick the cheapest.
          </p>

          {versions.map((v) => {
            const m = market?.versions[v.mint];
            const ck = checks[v.mint];
            const isBest = v.mint === chosen;
            return (
              <div key={v.mint} className={`rounded-2xl border bg-white p-4 ${isBest ? "border-ink shadow-[var(--shadow-card)]" : "border-line"}`}>
                <div className="flex items-center gap-3">
                  <CompanyLogo src={v.image} name={v.symbol} size={32} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold">{v.symbol}</span>
                      <Pill>{v.issuerLabel}</Pill>
                      {isBest && <Pill tone="lime">Best for you</Pill>}
                    </div>
                    <a
                      href={`https://solscan.io/token/${v.mint}`}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-0.5 inline-flex items-center gap-1 font-mono text-[11px] text-muted hover:text-ink"
                    >
                      {shortAddr(v.mint)} <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  <div className="text-right">
                    <div className="tabular font-semibold">{money(m?.priceUsd, currency, rate)}</div>
                    <div className="text-xs">
                      <Change value={m?.change24h} />
                    </div>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                  <Stat label="Onchain liquidity" value={money(m?.liquidityUsd, currency, rate, { compact: true })} />
                  <Stat label="DEX volume 24h" value={money(m?.dexVolume24h, currency, rate, { compact: true })} />
                  <div className="rounded-xl bg-paper px-2.5 py-2">
                    <div className="text-[10px] uppercase tracking-wide text-muted">Cost to buy {money(testUsd, currency, rate, { digits: 0 })}</div>
                    <div className="mt-0.5 flex items-center gap-1 font-semibold">
                      {!ck || ck.state === "loading" ? (
                        <Spinner className="text-muted" />
                      ) : ck.state === "ok" ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5 text-up" />
                          <span className={`tabular ${(ck.cost ?? 0) > 2 ? "text-warn" : ""}`}>{ck.cost !== null ? `${ck.cost.toFixed(2)}%` : "OK"}</span>
                        </>
                      ) : ck.reason === MARKET_CLOSED ? (
                        <span className="text-warn" title="This token is quoted by Jupiter's market makers only while US markets are open (Mon–Fri).">
                          Market closed
                        </span>
                      ) : (
                        <>
                          <XCircle className="h-3.5 w-3.5 text-down" />
                          <span className="text-down">{ck.reason}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          <p className="pt-2 text-[11px] leading-relaxed text-muted">
            Cost = price impact plus Jupiter&apos;s fee for this size, from a live Jupiter Ultra quote. xStocks trade in onchain pools around the clock; some issuers&apos;
            tokens are quoted by market makers only while US markets are open. Prices, liquidity and volume come from CoinGecko&apos;s onchain data for Solana.
          </p>
          <CoinGeckoCredit />
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-paper px-2.5 py-2">
      <div className="text-[10px] uppercase tracking-wide text-muted">{label}</div>
      <div className="tabular mt-0.5 font-semibold">{value}</div>
    </div>
  );
}
