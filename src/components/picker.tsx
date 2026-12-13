"use client";

import { useMemo, useState } from "react";
import { Check, Search, Sparkles, ScanText, Plus } from "lucide-react";
import { UNIVERSE } from "@/lib/universe";
import { amountNear, detectBrands } from "@/lib/engine";
import type { CompanyCategory } from "@/data/companies";
import { CompanyLogo, Pill } from "./ui";
import { money } from "@/lib/format";

export const EXAMPLE_STATEMENT = `12/01 NETFLIX.COM            17.99
12/02 OPENAI *CHATGPT        20.00
12/03 SPOTIFY P2F3C8         11.99
12/03 APPLE.COM/BILL          2.99
12/04 UBER *TRIP             23.40
12/05 STARBUCKS #01042        6.85
12/06 AMAZON PRIME*TR4K      14.99
12/08 CLAUDE.AI SUBSCR       20.00
12/09 MCDONALD'S F2231       11.20
12/10 STARLINK INTERNET     120.00`;

const CATEGORIES: ("All" | CompanyCategory)[] = [
  "All",
  "AI",
  "Streaming & media",
  "Phones & computers",
  "Shopping",
  "Food & drink",
  "Money & markets",
  "Space, cars & travel",
  "Health",
  "Games",
];

export type Found = { key: string; alias: string; monthly: number | null };

export function Picker({
  selected,
  onToggle,
  onAddMany,
}: {
  selected: Map<string, number>;
  onToggle: (key: string) => void;
  onAddMany: (found: Found[]) => void;
}) {
  const [text, setText] = useState("");
  const [found, setFound] = useState<Found[] | null>(null);
  const [cat, setCat] = useState<(typeof CATEGORIES)[number]>("All");
  const [q, setQ] = useState("");

  const scan = (t: string) => {
    const hits = detectBrands(t, UNIVERSE).map((h) => ({ key: h.key, alias: h.alias, monthly: amountNear(t, h.alias) }));
    setFound(hits);
    if (hits.length) onAddMany(hits);
  };

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return UNIVERSE.filter((c) => (cat === "All" || c.category === cat) && (!s || c.name.toLowerCase().includes(s) || c.uses.toLowerCase().includes(s) || c.aliases.some((a) => a.includes(s))));
  }, [cat, q]);

  return (
    <div className="grid gap-5 lg:grid-cols-[380px_1fr]">
      {/* Paste anything */}
      <div className="rounded-[var(--radius-card)] border border-line bg-white p-5 shadow-[var(--shadow-card)]">
        <div className="mb-3 flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-lime">
            <ScanText className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-[15px] font-semibold leading-tight">Paste your bank statement</h3>
            <p className="text-xs text-muted">Or a receipt, an App Store email, anything. Nothing leaves your browser.</p>
          </div>
        </div>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={"NETFLIX.COM  17.99\nOPENAI *CHATGPT  20.00\n…"}
          wrap="off"
          spellCheck={false}
          className="h-44 w-full resize-none rounded-2xl border border-line bg-paper/60 p-3 font-mono text-[12px] leading-relaxed outline-none placeholder:text-muted/70 focus:border-ink"
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            onClick={() => scan(text)}
            disabled={!text.trim()}
            className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
          >
            <Sparkles className="h-4 w-4" /> Find my companies
          </button>
          <button
            onClick={() => {
              setText(EXAMPLE_STATEMENT);
              scan(EXAMPLE_STATEMENT);
            }}
            className="rounded-full border border-line px-4 py-2 text-sm font-medium hover:border-ink"
          >
            Try an example
          </button>
        </div>
        {found && (
          <div className="mt-4 rise">
            {found.length ? (
              <>
                <p className="mb-2 text-xs font-medium text-muted">
                  Found {found.length} {found.length === 1 ? "company" : "companies"} you pay:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {found.map((f) => {
                    const c = UNIVERSE.find((u) => u.key === f.key)!;
                    return (
                      <Pill key={f.key} tone="brand">
                        {c.name}
                        {f.monthly ? <span className="tabular opacity-70">{money(f.monthly)}</span> : null}
                      </Pill>
                    );
                  })}
                </div>
              </>
            ) : (
              <p className="text-xs text-muted">No companies we can match yet. Pick them from the list instead.</p>
            )}
          </div>
        )}
      </div>

      {/* Pick from the list */}
      <div className="min-w-0">
        <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search Netflix, ChatGPT, Starlink, Temu…"
              className="h-11 w-full rounded-full border border-line bg-white pl-10 pr-4 text-sm outline-none focus:border-ink"
            />
          </label>
          <span className="text-xs text-muted">{UNIVERSE.length} companies on Solana</span>
        </div>
        <div className="-mx-1 mb-4 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCat(c)}
              className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium ${cat === c ? "bg-ink text-white" : "border border-line bg-white text-ink-2 hover:border-ink"}`}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-3 2xl:grid-cols-4">
          {list.map((c) => {
            const on = selected.has(c.key);
            return (
              <button
                key={c.key}
                onClick={() => onToggle(c.key)}
                aria-pressed={on}
                className={`group relative flex items-center gap-3 rounded-2xl border p-3 text-left transition ${
                  on ? "border-ink bg-white shadow-[var(--shadow-card)]" : "border-line bg-white/70 hover:border-line-2 hover:bg-white"
                }`}
              >
                {c.privateCo && (
                  <Pill tone="lime" className="absolute -top-2 left-3 !px-1.5 !py-0 !text-[10px] shadow-sm">
                    Pre-IPO
                  </Pill>
                )}
                <CompanyLogo src={c.image} name={c.name} size={36} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{c.name}</span>
                  <span className="block truncate text-xs text-muted">{c.uses}</span>
                </span>
                <span
                  className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${on ? "border-ink bg-ink text-white" : "border-line text-muted group-hover:border-ink group-hover:text-ink"}`}
                >
                  {on ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
