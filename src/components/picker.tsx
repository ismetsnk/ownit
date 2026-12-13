"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Search, Sparkles, ScanText, Plus, ImageUp, Camera, X } from "lucide-react";
import { UNIVERSE } from "@/lib/universe";
import { detectBrands, moneyNear, type Money } from "@/lib/engine";
import type { CompanyCategory } from "@/data/companies";
import { CompanyLogo, Pill, Spinner } from "./ui";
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

const EXAMPLE_SCREENSHOT = "/examples/subscriptions.png";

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

export type Found = { key: string; alias: string; money: Money | null };

type Ocr = { state: "idle" } | { state: "working"; preview: string; stage: string; progress: number } | { state: "done"; preview: string } | { state: "error"; message: string };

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
  const [ocr, setOcr] = useState<Ocr>({ state: "idle" });
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  const scan = useCallback(
    (t: string) => {
      const hits = detectBrands(t, UNIVERSE).map((h) => ({ key: h.key, alias: h.alias, money: moneyNear(t, h.alias) }));
      setFound(hits);
      if (hits.length) onAddMany(hits);
    },
    [onAddMany],
  );

  const readImage = useCallback(
    async (file: Blob) => {
      const preview = URL.createObjectURL(file);
      setOcr({ state: "working", preview, stage: "Loading the text reader", progress: 0 });
      try {
        const { readImageText } = await import("@/lib/ocr");
        const out = await readImageText(file, (p) =>
          setOcr({ state: "working", preview, stage: p.stage === "reading" ? "Reading your screenshot" : "Loading the text reader", progress: p.progress }),
        );
        setText(out.trim());
        setOcr({ state: "done", preview });
        scan(out);
      } catch (e) {
        setOcr({ state: "error", message: `Couldn't read that image (${String((e as Error).message || e).slice(0, 80)}). Try a sharper screenshot or paste the text.` });
      }
    },
    [scan],
  );

  // Ctrl+V a screenshot anywhere on the page (Win+Shift+S, then Ctrl+V).
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const item = [...(e.clipboardData?.items ?? [])].find((i) => i.type.startsWith("image/"));
      const file = item?.getAsFile();
      if (file) {
        e.preventDefault();
        readImage(file);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [readImage]);

  const onFiles = (files: FileList | null) => {
    const f = files?.[0];
    if (f && f.type.startsWith("image/")) readImage(f);
  };

  const tryScreenshot = async () => {
    const res = await fetch(EXAMPLE_SCREENSHOT);
    readImage(await res.blob());
  };

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return UNIVERSE.filter((c) => (cat === "All" || c.category === cat) && (!s || c.name.toLowerCase().includes(s) || c.uses.toLowerCase().includes(s) || c.aliases.some((a) => a.includes(s))));
  }, [cat, q]);

  const working = ocr.state === "working";

  return (
    <div className="grid gap-5 lg:grid-cols-[400px_1fr]">
      {/* Show us what you pay */}
      <div
        className={`relative rounded-[var(--radius-card)] border bg-white p-5 shadow-[var(--shadow-card)] transition ${dragging ? "border-brand ring-4 ring-brand-soft" : "border-line"}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          onFiles(e.dataTransfer.files);
        }}
      >
        <div className="mb-3 flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-lime">
            <ScanText className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-[15px] font-semibold leading-tight">Show us what you pay</h3>
            <p className="text-xs text-muted">A screenshot, a receipt photo or a bank statement. Read on your device; nothing is uploaded.</p>
          </div>
        </div>

        {/* Screenshot / photo */}
        <div className={`rounded-2xl border border-dashed p-3 ${dragging ? "border-brand bg-brand-soft/50" : "border-line-2 bg-paper/50"}`}>
          {ocr.state === "working" || ocr.state === "done" ? (
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={ocr.preview} alt="Your screenshot" className="h-16 w-12 shrink-0 rounded-lg border border-line object-cover object-top" />
              <div className="min-w-0 flex-1">
                {ocr.state === "working" ? (
                  <>
                    <p className="flex items-center gap-1.5 text-sm font-medium">
                      <Spinner className="text-brand" /> {ocr.stage}…
                    </p>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
                      <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${Math.round(ocr.progress * 100)}%` }} />
                    </div>
                  </>
                ) : (
                  <p className="text-sm font-medium">
                    Read on your device. <span className="text-muted">The text is below.</span>
                  </p>
                )}
              </div>
              {ocr.state === "done" && (
                <button onClick={() => setOcr({ state: "idle" })} className="rounded-full p-1.5 text-muted hover:bg-white hover:text-ink" aria-label="Clear screenshot">
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          ) : (
            <div className="text-center">
              <p className="text-sm font-medium">Drop a screenshot of your subscriptions</p>
              <p className="mt-0.5 text-[11px] text-muted">or paste one with Ctrl+V</p>
              <div className="mt-2.5 flex flex-wrap justify-center gap-2">
                <button
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-1.5 text-xs font-semibold text-white"
                >
                  <ImageUp className="h-3.5 w-3.5" /> Upload screenshot
                </button>
                <button
                  onClick={() => cameraRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-1.5 text-xs font-semibold hover:border-ink"
                >
                  <Camera className="h-3.5 w-3.5" /> Snap a receipt
                </button>
              </div>
            </div>
          )}
          {ocr.state === "error" && <p className="mt-2 text-xs text-down">{ocr.message}</p>}
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onFiles(e.target.files)} />
          <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => onFiles(e.target.files)} />
        </div>

        {/* Or text */}
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={"…or paste text\nNETFLIX.COM  17.99\nOPENAI *CHATGPT  20.00"}
          wrap="off"
          spellCheck={false}
          className="mt-3 h-36 w-full resize-none rounded-2xl border border-line bg-paper/60 p-3 font-mono text-[12px] leading-relaxed outline-none placeholder:text-muted/70 focus:border-ink"
        />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            onClick={() => scan(text)}
            disabled={!text.trim() || working}
            className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
          >
            <Sparkles className="h-4 w-4" /> Find my companies
          </button>
          <span className="text-xs text-muted">Try:</span>
          <button
            onClick={tryScreenshot}
            disabled={working}
            className="rounded-full border border-line px-3 py-1.5 text-xs font-medium hover:border-ink disabled:opacity-40"
          >
            a screenshot
          </button>
          <button
            onClick={() => {
              setOcr({ state: "idle" });
              setText(EXAMPLE_STATEMENT);
              scan(EXAMPLE_STATEMENT);
            }}
            disabled={working}
            className="rounded-full border border-line px-3 py-1.5 text-xs font-medium hover:border-ink disabled:opacity-40"
          >
            a statement
          </button>
        </div>
        {found && !working && (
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
                        {f.money ? <span className="tabular opacity-70">{money(f.money.amount, f.money.currency, 1)}</span> : null}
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
