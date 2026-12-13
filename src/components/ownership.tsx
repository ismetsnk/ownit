"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useWallet } from "@solana/wallet-adapter-react";
import { PublicKey } from "@solana/web3.js";
import { Search, Wallet } from "lucide-react";
import { COMPANY_BY_KEY, VERSION_BY_MINT } from "@/lib/universe";
import { useFx, useMarket } from "@/hooks/use-data";
import type { HoldingsResponse } from "@/lib/types";
import { amount, money, shortAddr } from "@/lib/format";
import { Change, CoinGeckoCredit, CompanyLogo, Pill, Spinner } from "./ui";
import { WalletButton } from "./header";

export function Ownership() {
  const { publicKey } = useWallet();
  const [manual, setManual] = useState("");
  const [lookedUp, setLookedUp] = useState<string | null>(null);
  const [inputError, setInputError] = useState<string | null>(null);
  // Each result remembers which wallet it belongs to, so loading is derived, not stored.
  const [result, setResult] = useState<{ owner: string; data?: HoldingsResponse; error?: string } | null>(null);
  const { market } = useMarket();
  const fx = useFx();

  const owner = lookedUp ?? publicKey?.toBase58() ?? null;
  const current = result && result.owner === owner ? result : null;
  const loading = Boolean(owner) && !current;
  const data = current?.data ?? null;
  const error = inputError ?? current?.error ?? null;

  useEffect(() => {
    if (!owner) return;
    let alive = true;
    fetch(`/api/holdings?owner=${owner}`)
      .then((r) => r.json())
      .then((j) => alive && setResult(j.error ? { owner, error: j.error } : { owner, data: j }))
      .catch((e) => alive && setResult({ owner, error: String(e) }));
    return () => {
      alive = false;
    };
  }, [owner]);

  const rows = useMemo(() => {
    if (!data) return [];
    const byCompany = new Map<string, { value: number; change: number | null; items: { mint: string; symbol: string; issuer: string; amount: number; value: number | null }[] }>();
    for (const h of data.holdings) {
      const v = VERSION_BY_MINT.get(h.mint);
      if (!v) continue;
      const m = market?.versions[h.mint];
      const value = m?.priceUsd ? m.priceUsd * h.amount : null;
      const entry = byCompany.get(v.companyKey) ?? { value: 0, change: m?.change24h ?? null, items: [] };
      entry.value += value ?? 0;
      entry.items.push({ mint: h.mint, symbol: v.symbol, issuer: v.issuerLabel, amount: h.amount, value });
      byCompany.set(v.companyKey, entry);
    }
    return [...byCompany].map(([key, e]) => ({ key, ...e })).sort((a, b) => b.value - a.value);
  }, [data, market]);

  const total = rows.reduce((a, r) => a + r.value, 0);

  const lookup = () => {
    try {
      setLookedUp(new PublicKey(manual.trim()).toBase58());
      setInputError(null);
    } catch {
      setInputError("That doesn't look like a Solana address.");
    }
  };

  return (
    <div>
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-4xl font-bold sm:text-5xl">What you own</h1>
          <p className="mt-2 max-w-xl text-muted">Every tokenized share in a Solana wallet, grouped by the company behind it and priced with live CoinGecko data.</p>
        </div>
        <div className="flex w-full max-w-md gap-2">
          <label className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={manual}
              onChange={(e) => setManual(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && lookup()}
              placeholder="Or look up any wallet address"
              className="h-11 w-full rounded-full border border-line bg-white pl-10 pr-4 text-sm outline-none focus:border-ink"
            />
          </label>
          <button onClick={lookup} className="rounded-full border border-line bg-white px-4 text-sm font-medium hover:border-ink">
            Look up
          </button>
        </div>
      </div>

      {!owner ? (
        <div className="rounded-[var(--radius-card)] border border-dashed border-line-2 bg-white/60 p-12 text-center">
          <Wallet className="mx-auto h-8 w-8 text-muted" />
          <p className="mt-3 font-semibold">Connect a wallet to see your companies</p>
          <p className="mt-1 text-sm text-muted">Read-only. We only look at public balances.</p>
          <WalletButton className="mt-5" />
        </div>
      ) : loading && !data ? (
        <div className="grid gap-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton h-20 rounded-2xl" />
          ))}
        </div>
      ) : error ? (
        <p className="rounded-2xl bg-down-soft p-4 text-sm text-down">{error}</p>
      ) : data ? (
        <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
          <div className="min-w-0">
            {rows.length === 0 ? (
              <div className="rounded-[var(--radius-card)] border border-line bg-white p-10 text-center">
                <p className="font-semibold">No tokenized shares in {shortAddr(owner)} yet</p>
                <p className="mt-1 text-sm text-muted">Build your life portfolio and buy your first basket.</p>
                <Link href="/#build" className="mt-5 inline-flex rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white">
                  Build my life portfolio
                </Link>
              </div>
            ) : (
              <ul className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-white shadow-[var(--shadow-card)]">
                {rows.map((r, i) => {
                  const c = COMPANY_BY_KEY.get(r.key)!;
                  return (
                    <li key={r.key} className={`flex items-center gap-3 px-4 py-3.5 ${i ? "border-t border-line" : ""}`}>
                      <CompanyLogo src={c.image} name={c.name} size={42} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 font-semibold">
                          {c.name}
                          {c.privateCo && <Pill tone="lime" className="!px-1.5 !py-0 !text-[10px]">Pre-IPO</Pill>}
                        </div>
                        <div className="truncate text-xs text-muted">
                          {r.items.map((it) => `${amount(it.amount)} ${it.symbol}`).join(" + ")} · you use: {c.uses}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="tabular font-semibold">{money(r.value, "usd", 1)}</div>
                        <div className="text-xs">
                          <Change value={r.change} />
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            <div className="mt-3">
              <CoinGeckoCredit />
            </div>
          </div>
          <aside className="space-y-3 lg:sticky lg:top-20 lg:self-start">
            <div className="rounded-[var(--radius-card)] bg-ink p-5 text-white shadow-[var(--shadow-pop)]">
              <p className="text-xs uppercase tracking-wider text-white/60">Shares of companies you use</p>
              <p className="mt-2 font-display tabular text-4xl font-bold">{money(total, "usd", 1)}</p>
              <p className="mt-1 text-sm text-white/70">
                {rows.length} {rows.length === 1 ? "company" : "companies"} · {shortAddr(owner)}
              </p>
              {fx.rates.try && <p className="mt-3 text-xs text-white/50">≈ {money(total, "try", fx.rates.try)}</p>}
            </div>
            <div className="rounded-[var(--radius-card)] border border-line bg-white p-5 text-sm">
              <p className="flex justify-between">
                <span className="text-muted">USDC ready to invest</span>
                <span className="tabular font-semibold">{amount(data.usdc)}</span>
              </p>
              <p className="mt-1 flex justify-between">
                <span className="text-muted">SOL</span>
                <span className="tabular font-semibold">{amount(data.sol)}</span>
              </p>
              <Link href="/#portfolio" className="mt-4 inline-flex w-full justify-center rounded-full bg-brand px-4 py-2.5 font-semibold text-white">
                Add more companies
              </Link>
            </div>
            {loading && (
              <p className="flex items-center gap-2 text-xs text-muted">
                <Spinner /> refreshing
              </p>
            )}
          </aside>
        </div>
      ) : null}
    </div>
  );
}
