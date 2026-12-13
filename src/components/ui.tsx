"use client";

import { useState, type ReactNode } from "react";

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 font-display text-[22px] font-extrabold tracking-tight ${className}`}>
      <span className="relative inline-flex h-6 w-6 items-center justify-center rounded-full bg-ink">
        <span className="h-2.5 w-2.5 rounded-full bg-lime" />
      </span>
      ownit
    </span>
  );
}

export function CompanyLogo({ src, name, size = 40 }: { src?: string; name: string; size?: number }) {
  const [broken, setBroken] = useState(false);
  const initials = name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-line bg-white"
      style={{ width: size, height: size }}
    >
      {src && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" width={size} height={size} className="h-full w-full object-cover" onError={() => setBroken(true)} loading="lazy" />
      ) : (
        <span className="text-xs font-semibold text-ink-2">{initials}</span>
      )}
    </span>
  );
}

export function Pill({ children, tone = "neutral", className = "" }: { children: ReactNode; tone?: "neutral" | "brand" | "up" | "down" | "warn" | "lime" | "dark"; className?: string }) {
  const tones: Record<string, string> = {
    neutral: "bg-paper text-ink-2 border-line",
    brand: "bg-brand-soft text-brand-ink border-transparent",
    up: "bg-up-soft text-up border-transparent",
    down: "bg-down-soft text-down border-transparent",
    warn: "bg-warn-soft text-warn border-transparent",
    lime: "bg-lime text-ink border-transparent",
    dark: "bg-ink text-white border-transparent",
  };
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium ${tones[tone]} ${className}`}>{children}</span>;
}

export function Change({ value }: { value: number | null | undefined }) {
  if (value === null || value === undefined || !Number.isFinite(value)) return <span className="text-muted">–</span>;
  const up = value >= 0;
  return (
    <span className={`tabular font-medium ${up ? "text-up" : "text-down"}`}>
      {up ? "▲" : "▼"} {Math.abs(value).toFixed(2)}%
    </span>
  );
}

export function Spinner({ className = "" }: { className?: string }) {
  return <span className={`inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent ${className}`} aria-hidden />;
}

export function CoinGeckoCredit({ className = "" }: { className?: string }) {
  return (
    <a
      href="https://www.coingecko.com/en/api"
      target="_blank"
      rel="noreferrer"
      className={`inline-flex items-center gap-1.5 text-xs text-muted hover:text-ink ${className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-[#8DC63F]" aria-hidden />
      Data by <span className="font-medium underline decoration-line-2 underline-offset-2">CoinGecko API</span>
    </a>
  );
}
