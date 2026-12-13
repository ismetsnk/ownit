"use client";

import { useState } from "react";
import { Zap, ExternalLink, Check, Copy } from "lucide-react";
import { blinkUrl, tweetIntent, type SharePick } from "@/lib/share";

/** "Turn this portfolio into a Solana Blink": anyone can buy the basket from a post. */
export function BlinkCard({ picks, origin, owned }: { picks: SharePick[]; origin: string; owned: boolean }) {
  const [copied, setCopied] = useState(false);
  if (!picks.length || !origin) return null;
  const url = blinkUrl(origin, picks);
  return (
    <div className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-white p-5 shadow-[var(--shadow-card)]">
      <div className="flex items-start gap-3">
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#9945ff] to-[#14f195] text-white">
          <Zap className="h-4 w-4" />
        </span>
        <div>
          <p className="font-semibold leading-tight">Make it a Solana Blink</p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted">
            Your life portfolio becomes a Solana Action: anyone who opens your link can buy the same basket in SOL, one tap per company.
          </p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <a
          href={tweetIntent(origin, picks, owned)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-ink px-3 py-2 text-xs font-semibold text-white hover:bg-black"
        >
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current" aria-hidden>
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
          </svg>
          Post on X
        </a>
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center justify-center gap-1.5 rounded-full border border-line px-3 py-2 text-xs font-semibold hover:border-ink"
        >
          Open the Blink <ExternalLink className="h-3 w-3" />
        </a>
      </div>
      <button
        onClick={() => {
          navigator.clipboard?.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        }}
        className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium text-ink-2 hover:bg-paper"
      >
        {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />} {copied ? "Blink link copied" : "Copy Blink link"}
      </button>
    </div>
  );
}
