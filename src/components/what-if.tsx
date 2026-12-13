"use client";

import { useMemo } from "react";
import { TrendingUp } from "lucide-react";
import { replaySubscription, type WhatIf as Replay } from "@/lib/engine";
import { COMPANY_BY_KEY } from "@/lib/universe";
import type { HistoryPoint } from "@/lib/types";
import { money } from "@/lib/format";
import { CompanyLogo } from "./ui";

type Row = { key: string; monthly: number; coinId: string };

const day = (t: number) => Math.floor(t / 86_400_000);

export function WhatIfCard({ rows, histories, currency, rate }: { rows: Row[]; histories: Record<string, HistoryPoint[]>; currency: string; rate: number }) {
  const result = useMemo(() => {
    const per: { key: string; r: Replay }[] = [];
    for (const row of rows) {
      const prices = histories[row.coinId];
      if (!prices?.length) continue;
      const r = replaySubscription(prices, row.monthly, 12);
      if (r) per.push({ key: row.key, r });
    }
    if (!per.length) return null;
    // Merge daily series, carrying each company's last value forward.
    const days = new Set<number>();
    const maps = per.map(({ r }) => {
      const m = new Map<number, { paid: number; value: number }>();
      for (const p of r.series) {
        m.set(day(p.t), p);
        days.add(day(p.t));
      }
      return m;
    });
    const sorted = [...days].sort((a, b) => a - b);
    const last = maps.map(() => ({ paid: 0, value: 0 }));
    const series = sorted.map((d) => {
      maps.forEach((m, i) => {
        const v = m.get(d);
        if (v) last[i] = v;
      });
      return { d, paid: last.reduce((a, b) => a + b.paid, 0), value: last.reduce((a, b) => a + b.value, 0) };
    });
    const paid = per.reduce((a, b) => a + b.r.paid, 0);
    const value = per.reduce((a, b) => a + b.r.value, 0);
    return { per, series, paid, value };
  }, [rows, histories]);

  const loading = rows.length > 0 && !result && rows.some((r) => !histories[r.coinId]);

  if (!rows.length) {
    return (
      <div className="rounded-[var(--radius-card)] border border-dashed border-line-2 p-5 text-sm text-muted">
        Add what you pay each month to see what that money would be worth if it had bought the company instead.
      </div>
    );
  }
  if (loading) return <div className="skeleton h-[260px] rounded-[var(--radius-card)]" />;
  if (!result) return null;

  const gain = result.value - result.paid;
  const gainPct = result.paid ? (gain / result.paid) * 100 : 0;
  const W = 560;
  const H = 150;
  const max = Math.max(...result.series.map((s) => Math.max(s.paid, s.value)), 1);
  const x = (i: number) => (i / Math.max(1, result.series.length - 1)) * W;
  const y = (v: number) => H - (v / max) * (H - 8) - 4;
  const valuePath = result.series.map((s, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(s.value).toFixed(1)}`).join("");
  const paidPath = result.series.map((s, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(s.paid).toFixed(1)}`).join("");
  const area = `${valuePath}L${W},${H}L0,${H}Z`;
  const months = Math.max(...result.per.map((p) => p.r.months));

  return (
    <div className="overflow-hidden rounded-[var(--radius-card)] bg-ink p-5 text-white shadow-[var(--shadow-pop)]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-white/60">
            <TrendingUp className="h-3.5 w-3.5" /> If your subscriptions had bought shares
          </p>
          <p className="mt-2 text-sm text-white/70">
            Last {months} months you paid <span className="tabular font-semibold text-white">{money(result.paid, currency, rate)}</span>. The same money, invested each month:
          </p>
          <p className="mt-1 flex items-baseline gap-3">
            <span className="font-display tabular text-4xl font-bold">{money(result.value, currency, rate)}</span>
            <span className={`tabular text-sm font-semibold ${gain >= 0 ? "text-lime" : "text-[#ff8a8f]"}`}>
              {gain >= 0 ? "+" : ""}
              {money(gain, currency, rate, { digits: 2 })} ({gainPct >= 0 ? "+" : ""}
              {gainPct.toFixed(1)}%)
            </span>
          </p>
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-4 h-[150px] w-full" preserveAspectRatio="none" role="img" aria-label="Value of invested subscriptions over time versus money paid">
        <defs>
          <linearGradient id="wf" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#d8ff3c" stopOpacity="0.35" />
            <stop offset="1" stopColor="#d8ff3c" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#wf)" />
        <path d={paidPath} fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1.5" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
        <path d={valuePath} fill="none" stroke="#d8ff3c" strokeWidth="2.25" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="mt-1 flex items-center gap-4 text-[11px] text-white/60">
        <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 bg-lime" /> Value if invested</span>
        <span className="flex items-center gap-1.5"><span className="h-0 w-4 border-t border-dashed border-white/60" /> Money you paid</span>
      </div>
      <div className="mt-4 grid gap-1.5 sm:grid-cols-2">
        {[...result.per]
          .sort((a, b) => b.r.value - b.r.paid - (a.r.value - a.r.paid))
          .slice(0, 6)
          .map(({ key, r }) => {
            const c = COMPANY_BY_KEY.get(key)!;
            const g = r.paid ? ((r.value - r.paid) / r.paid) * 100 : 0;
            return (
              <div key={key} className="flex items-center gap-2 rounded-xl bg-white/5 px-2.5 py-2 text-xs">
                <CompanyLogo src={c.image} name={c.name} size={22} />
                <span className="flex-1 truncate">{c.name}</span>
                <span className="tabular text-white/60">{money(r.paid, currency, rate, { digits: 0 })} →</span>
                <span className="tabular font-semibold">{money(r.value, currency, rate, { digits: 0 })}</span>
                <span className={`tabular w-14 text-right ${g >= 0 ? "text-lime" : "text-[#ff8a8f]"}`}>{g >= 0 ? "+" : ""}{g.toFixed(0)}%</span>
              </div>
            );
          })}
      </div>
      <p className="mt-3 text-[11px] leading-relaxed text-white/45">
        Replays daily CoinGecko prices of each tokenized share, buying on the first day of each month. Newer tokens use the months since they launched. Past results don&apos;t predict future ones.
      </p>
    </div>
  );
}
