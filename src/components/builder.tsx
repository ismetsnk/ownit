"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRight, ChevronRight, Layers, Trash2, Link2, Check } from "lucide-react";
import { UNIVERSE, COMPANY_BY_KEY } from "@/lib/universe";
import { allocate, rankVersions } from "@/lib/engine";
import { SOL_MINT, USDC_MINT } from "@/lib/jupiter";
import { CURRENCIES, money } from "@/lib/format";
import { useDebounced, useFx, useHistories, useMarket } from "@/hooks/use-data";
import { useRoutes, type RouteState } from "@/hooks/use-routes";
import { Picker, type Found } from "./picker";
import { WhatIfCard } from "./what-if";
import { VersionsDrawer } from "./versions-drawer";
import { BuyModal } from "./buy-modal";
import { CoinGeckoCredit, CompanyLogo, Pill, Spinner } from "./ui";
import { BlinkCard } from "./blink-card";
import { pageUrl } from "@/lib/share";

type Sel = { key: string; monthly: number }[];
const STORE = "ownit:v1";
const BUDGETS = [10, 25, 50, 100];

function parseShare(p: string | null): Sel | null {
  if (!p) return null;
  const out: Sel = [];
  for (const part of p.split(",")) {
    const [key, m] = part.split(":");
    if (COMPANY_BY_KEY.has(key)) out.push({ key, monthly: Math.max(0, Number(m) || 0) });
  }
  return out.length ? out : null;
}

export function Builder() {
  const [sel, setSel] = useState<Sel>([]);
  const [budget, setBudget] = useState(50);
  const [mode, setMode] = useState<"spend" | "equal">("spend");
  const [currency, setCurrency] = useState<string>("usd");
  const [payWith, setPayWith] = useState<string>(USDC_MINT);
  const [drawer, setDrawer] = useState<string | null>(null);
  const [buying, setBuying] = useState(false);
  const [copied, setCopied] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const { market } = useMarket();
  const fx = useFx();
  const rate = fx.rates[currency] ?? 1;

  // Restore from a share link first, then from this browser. This has to run
  // after hydration (the page is prerendered), so it is a one-time effect.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const url = new URL(window.location.href);
    const shared = parseShare(url.searchParams.get("p"));
    try {
      const saved = JSON.parse(localStorage.getItem(STORE) || "null");
      if (saved) {
        if (!shared && Array.isArray(saved.sel)) setSel(saved.sel.filter((s: { key: string }) => COMPANY_BY_KEY.has(s.key)));
        if (saved.budget) setBudget(saved.budget);
        if (saved.mode) setMode(saved.mode);
        if (saved.currency) setCurrency(saved.currency);
      }
    } catch {}
    if (shared) setSel(shared);
    if (url.searchParams.get("b")) setBudget(Math.max(1, Number(url.searchParams.get("b")) || 25));
    // ?c=<company> deep-links straight into the version comparison.
    const compare = url.searchParams.get("c");
    if (compare && COMPANY_BY_KEY.has(compare)) setDrawer(compare);
    setHydrated(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (hydrated) localStorage.setItem(STORE, JSON.stringify({ sel, budget, mode, currency }));
  }, [sel, budget, mode, currency, hydrated]);

  const selectedMap = useMemo(() => new Map(sel.map((s) => [s.key, s.monthly])), [sel]);

  const toggle = useCallback((key: string) => {
    setSel((s) => (s.some((x) => x.key === key) ? s.filter((x) => x.key !== key) : [...s, { key, monthly: COMPANY_BY_KEY.get(key)!.monthly }]));
  }, []);

  // Amounts found in a statement or screenshot can be in any currency: store them in USD.
  const rates = fx.rates;
  const addMany = useCallback(
    (found: Found[]) => {
      const toUsd = (f: Found) => {
        if (!f.money) return null;
        const r = f.money.currency === "usd" ? 1 : rates[f.money.currency];
        return r ? Math.round((f.money.amount / r) * 100) / 100 : null;
      };
      setSel((s) => {
        const next = [...s];
        for (const f of found) {
          const usd = toUsd(f);
          const i = next.findIndex((x) => x.key === f.key);
          if (i >= 0) next[i] = { ...next[i], monthly: usd ?? next[i].monthly };
          else next.push({ key: f.key, monthly: usd ?? COMPANY_BY_KEY.get(f.key)!.monthly });
        }
        return next;
      });
      setTimeout(() => document.getElementById("portfolio")?.scrollIntoView({ behavior: "smooth", block: "start" }), 250);
    },
    [rates],
  );

  const setMonthly = (key: string, monthly: number) => setSel((s) => s.map((x) => (x.key === key ? { ...x, monthly } : x)));

  const totalMonthly = sel.reduce((a, s) => a + s.monthly, 0);
  const alloc = useMemo(() => allocate(sel, budget, mode), [sel, budget, mode]);
  const legs = useMemo(() => sel.map((s) => ({ key: s.key, usd: alloc.get(s.key) ?? 0 })), [sel, alloc]);
  const debouncedLegs = useDebounced(legs, 450);
  const routes = useRoutes(debouncedLegs, market, payWith, fx.solUsd);

  // What-if uses the version we'd buy, or the most liquid one while routes load.
  const historyRows = useMemo(
    () =>
      sel
        .filter((s) => s.monthly > 0)
        .map((s) => {
          const c = COMPANY_BY_KEY.get(s.key)!;
          const coinId = routes[s.key]?.best?.version.coinId ?? rankVersions(c.versions, market?.versions)[0].coinId;
          return { key: s.key, monthly: s.monthly, coinId };
        }),
    [sel, routes, market],
  );
  const histories = useHistories(historyRows.map((r) => r.coinId));

  const readyLegs = legs.filter((l) => routes[l.key]?.status === "ok");
  const loadingRoutes = legs.some((l) => !routes[l.key] || routes[l.key].status === "loading");
  const tooSmall = legs.some((l) => l.usd > 0 && l.usd < 1);

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const shareUrl = useMemo(() => pageUrl(origin, sel, budget), [origin, sel, budget]);

  return (
    <>
      {/* STEP 1 */}
      <section id="build" className="mx-auto w-full max-w-6xl scroll-mt-20 px-5 py-12">
        <StepTitle n={1} title="What do you pay for?" sub="Paste a statement or tap the apps, shops and services you use. We match each one to the company behind it." />
        <Picker selected={selectedMap} onToggle={toggle} onAddMany={addMany} />
      </section>

      {/* STEP 2 */}
      <section id="portfolio" className="mx-auto w-full max-w-6xl scroll-mt-20 px-5 pb-16">
        <StepTitle n={2} title="Your life portfolio" sub="The companies you pay, as tokenized shares on Solana. We find every version, test a real buy on Jupiter and pick the cheapest." />

        {sel.length === 0 ? (
          <div className="rounded-[var(--radius-card)] border border-dashed border-line-2 bg-white/50 p-10 text-center">
            <Layers className="mx-auto h-8 w-8 text-muted" />
            <p className="mt-3 font-semibold">Nothing here yet</p>
            <p className="mt-1 text-sm text-muted">Pick a few companies above, or try the example statement.</p>
          </div>
        ) : (
          <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
            <div className="min-w-0 space-y-5">
              {/* Summary + controls */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-[var(--radius-card)] border border-line bg-white p-5 shadow-[var(--shadow-card)]">
                  <p className="text-xs font-medium uppercase tracking-wider text-muted">You pay every month</p>
                  <p className="mt-2 font-display tabular text-4xl font-bold">{money(totalMonthly, currency, rate)}</p>
                  <p className="mt-1 text-sm text-muted">
                    to {sel.length} {sel.length === 1 ? "company" : "companies"}. Your stake in them today: <span className="font-semibold text-ink">zero</span>.
                  </p>
                </div>
                <div className="rounded-[var(--radius-card)] border border-line bg-white p-5 shadow-[var(--shadow-card)]">
                  <p className="text-xs font-medium uppercase tracking-wider text-muted">Own them for</p>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="font-display text-3xl font-bold text-muted">$</span>
                    <input
                      type="number"
                      min={1}
                      step={1}
                      value={budget}
                      onChange={(e) => setBudget(Math.max(0, Number(e.target.value)))}
                      className="tabular w-28 bg-transparent font-display text-4xl font-bold outline-none"
                      aria-label="Budget in US dollars"
                    />
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {BUDGETS.map((b) => (
                      <button
                        key={b}
                        onClick={() => setBudget(b)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${budget === b ? "bg-ink text-white" : "bg-paper text-ink-2 hover:bg-line"}`}
                      >
                        ${b}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Segmented
                  value={mode}
                  onChange={(v) => setMode(v as "spend" | "equal")}
                  options={[
                    { value: "spend", label: "Split by what I pay" },
                    { value: "equal", label: "Split equally" },
                  ]}
                />
                <Segmented
                  value={payWith}
                  onChange={setPayWith}
                  options={[
                    { value: USDC_MINT, label: "Pay with USDC" },
                    { value: SOL_MINT, label: "Pay with SOL" },
                  ]}
                />
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="h-8 rounded-full border border-line bg-white px-3 font-medium outline-none"
                  aria-label="Display currency"
                >
                  {CURRENCIES.filter((c) => fx.rates[c] || c === "usd").map((c) => (
                    <option key={c} value={c}>
                      Show in {c.toUpperCase()}
                    </option>
                  ))}
                </select>
              </div>

              {/* Rows */}
              <ul className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-white shadow-[var(--shadow-card)]">
                {sel.map((s, i) => (
                  <Row
                    key={s.key}
                    companyKey={s.key}
                    monthly={s.monthly}
                    usd={alloc.get(s.key) ?? 0}
                    share={budget ? ((alloc.get(s.key) ?? 0) / budget) * 100 : 0}
                    route={routes[s.key]}
                    currency={currency}
                    rate={rate}
                    first={i === 0}
                    onMonthly={(m) => setMonthly(s.key, m)}
                    onRemove={() => toggle(s.key)}
                    onCompare={() => setDrawer(s.key)}
                  />
                ))}
              </ul>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CoinGeckoCredit />
                <span className="text-xs text-muted">
                  {market ? `Prices updated ${new Date(market.updatedAt).toLocaleTimeString()}` : "Loading live prices…"}
                </span>
              </div>
            </div>

            {/* Sidebar */}
            <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
              <div className="rounded-[var(--radius-card)] border border-ink bg-white p-5 shadow-[var(--shadow-card)]">
                <p className="text-sm text-ink-2">
                  Buy <span className="font-semibold text-ink">{readyLegs.length}</span> of {sel.length} companies for{" "}
                  <span className="tabular font-semibold text-ink">{money(readyLegs.reduce((a, l) => a + l.usd, 0), currency, rate)}</span>
                </p>
                <button
                  onClick={() => setBuying(true)}
                  disabled={!readyLegs.length || loadingRoutes}
                  className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand px-5 py-3.5 text-[15px] font-semibold text-white hover:bg-brand-ink disabled:opacity-50"
                >
                  {loadingRoutes ? (
                    <>
                      <Spinner /> Finding the best prices…
                    </>
                  ) : (
                    <>
                      Own them in one tap <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
                {tooSmall && <p className="mt-2 text-xs text-warn">Some companies get less than $1. Raise the amount or remove a few.</p>}
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(shareUrl);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1600);
                  }}
                  className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium text-ink-2 hover:bg-paper"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />} {copied ? "Link copied" : "Copy a link to this portfolio"}
                </button>
              </div>
              <BlinkCard picks={sel} origin={origin} owned={false} />
              <WhatIfCard rows={historyRows} histories={histories} currency={currency} rate={rate} />
            </aside>
          </div>
        )}
      </section>

      {drawer && (
        <VersionsDrawer
          companyKey={drawer}
          usd={alloc.get(drawer) ?? 10}
          market={market}
          route={routes[drawer]}
          currency={currency}
          rate={rate}
          onClose={() => setDrawer(null)}
        />
      )}
      {buying && (
        <BuyModal
          legs={sel.map((s) => ({ key: s.key, usd: alloc.get(s.key) ?? 0, route: routes[s.key] ?? { status: "none", usd: 0, tried: [] } }))}
          inputMint={payWith}
          solUsd={fx.solUsd}
          currency={currency}
          rate={rate}
          picks={sel}
          origin={origin}
          onPayWith={setPayWith}
          onClose={() => setBuying(false)}
          onDone={() => {}}
        />
      )}
    </>
  );
}

function StepTitle({ n, title, sub }: { n: number; title: string; sub: string }) {
  return (
    <div className="mb-6 flex items-start gap-4">
      <span className="mt-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink font-display text-lg font-bold text-lime">{n}</span>
      <div>
        <h2 className="font-display text-3xl font-bold sm:text-4xl">{title}</h2>
        <p className="mt-1 max-w-2xl text-[15px] text-muted">{sub}</p>
      </div>
    </div>
  );
}

function Segmented({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return (
    <div className="inline-flex rounded-full border border-line bg-white p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={`rounded-full px-3 py-1.5 font-medium ${value === o.value ? "bg-ink text-white" : "text-ink-2 hover:text-ink"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Row({
  companyKey,
  monthly,
  usd,
  share,
  route,
  currency,
  rate,
  first,
  onMonthly,
  onRemove,
  onCompare,
}: {
  companyKey: string;
  monthly: number;
  usd: number;
  share: number;
  route?: RouteState;
  currency: string;
  rate: number;
  first: boolean;
  onMonthly: (m: number) => void;
  onRemove: () => void;
  onCompare: () => void;
}) {
  const c = COMPANY_BY_KEY.get(companyKey)!;
  const best = route?.best;
  return (
    <li className={`grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2 px-4 py-3.5 sm:grid-cols-[auto_1.3fr_110px_1fr_auto] ${first ? "" : "border-t border-line"}`}>
      <CompanyLogo src={c.image} name={c.name} size={40} />
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="truncate font-semibold">{c.name}</span>
          {c.privateCo && <Pill tone="lime" className="!px-1.5 !py-0 !text-[10px]">Pre-IPO</Pill>}
        </div>
        <div className="truncate text-xs text-muted">{c.uses}</div>
      </div>

      <label className="col-span-3 flex items-center gap-1 rounded-full border border-line bg-paper/60 px-3 py-1 text-xs sm:col-span-1" title="What you pay per month">
        <span className="text-muted">$</span>
        <input
          type="number"
          min={0}
          step={0.01}
          value={monthly}
          onChange={(e) => onMonthly(Math.max(0, Number(e.target.value)))}
          className="tabular w-full bg-transparent font-semibold outline-none"
          aria-label={`Monthly spend on ${c.name}`}
        />
        <span className="text-muted">/mo</span>
      </label>

      <button onClick={onCompare} className="col-span-3 flex items-center gap-2 rounded-xl px-2 py-1.5 text-left hover:bg-paper sm:col-span-1" title="Compare every version">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="tabular text-sm font-semibold">{money(usd, currency, rate)}</span>
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-paper">
              <span className="block h-full rounded-full bg-brand" style={{ width: `${Math.min(100, share)}%` }} />
            </span>
          </div>
          <div className="mt-0.5 flex min-w-0 items-center gap-1 whitespace-nowrap text-[11px] text-muted">
            {!route || route.status === "loading" ? (
              <>
                <Spinner /> testing {c.versions.length} {c.versions.length === 1 ? "version" : "versions"}
              </>
            ) : route.status === "ok" && best ? (
              <>
                <span className="font-semibold text-ink">{best.version.symbol}</span>
                <span className="truncate">· {best.version.issuerLabel}</span>
                {best.costPct !== null && <span className={`shrink-0 ${best.costPct > 2 ? "text-warn" : ""}`}>· {best.costPct.toFixed(2)}%</span>}
              </>
            ) : route.status === "skip" ? (
              <span className="text-warn">Under $1, skipped</span>
            ) : route.reason === "market-closed" ? (
              <span className="truncate text-warn" title="Only tradable while US markets are open (Mon–Fri, 9:30–16:00 New York)">
                US market closed · buyable Mon–Fri
              </span>
            ) : (
              <span className="text-down">No buyable version right now</span>
            )}
          </div>
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-muted" />
      </button>

      <button onClick={onRemove} className="row-start-1 col-start-3 rounded-full p-2 text-muted hover:bg-paper hover:text-down sm:col-start-auto sm:row-start-auto" aria-label={`Remove ${c.name}`}>
        <Trash2 className="h-4 w-4" />
      </button>
    </li>
  );
}

export const UNIVERSE_COUNT = UNIVERSE.length;
