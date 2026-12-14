"use client";

import { useEffect, useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { VersionedTransaction } from "@solana/web3.js";
import { X, CheckCircle2, XCircle, ExternalLink, ShieldCheck, Share2 } from "lucide-react";
import { COMPANY_BY_KEY } from "@/lib/universe";
import { swapTransactionFor, SOL_MINT, USDC_MINT } from "@/lib/jupiter";
import { inputAmount, type RouteState } from "@/hooks/use-routes";
import type { HoldingsResponse } from "@/lib/types";
import { amount as fmtAmount, money } from "@/lib/format";
import { CompanyLogo, Pill, Spinner } from "./ui";
import { tweetIntent, type SharePick } from "@/lib/share";

type LegStatus = "ready" | "building" | "built" | "sending" | "done" | "failed" | "skipped";
type Leg = { key: string; usd: number; route: RouteState; status: LegStatus; sig?: string; error?: string };

const b64ToBytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

export function BuyModal({
  legs: initial,
  inputMint,
  solUsd,
  currency,
  rate,
  picks,
  origin,
  onClose,
  onDone,
  onPayWith,
}: {
  legs: { key: string; usd: number; route: RouteState }[];
  inputMint: string;
  solUsd: number | null;
  currency: string;
  rate: number;
  picks: SharePick[];
  origin: string;
  onClose: () => void;
  onDone: () => void;
  onPayWith: (mint: string) => void;
}) {
  const { publicKey, sendTransaction, wallet } = useWallet();
  const { connection } = useConnection();
  const { setVisible } = useWalletModal();
  const [legs, setLegs] = useState<Leg[]>(() => initial.map((l) => ({ ...l, status: l.route.best ? "ready" : "skipped" })));
  const [phase, setPhase] = useState<"review" | "working" | "finished">("review");
  const [balances, setBalances] = useState<HoldingsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const buyable = legs.filter((l) => l.status !== "skipped");
  const total = buyable.reduce((a, l) => a + l.usd, 0);
  const payLabel = inputMint === USDC_MINT ? "USDC" : "SOL";
  const need = inputMint === USDC_MINT ? total : solUsd ? total / solUsd : null;
  const have = balances ? (inputMint === USDC_MINT ? balances.usdc : balances.sol) : null;
  // Paying in SOL also needs a little SOL left over for fees.
  const short = need !== null && have !== null && have < need + (inputMint === SOL_MINT ? 0.01 : 0);
  const lowSol = balances !== null && balances.sol < 0.004;
  // Most wallets hold SOL, not USDC: offer to switch when SOL covers the basket.
  const canPayWithSol = short && inputMint === USDC_MINT && balances !== null && solUsd !== null && balances.sol >= total / solUsd + 0.01;

  useEffect(() => {
    if (!publicKey) return;
    fetch(`/api/holdings?owner=${publicKey.toBase58()}`)
      .then((r) => r.json())
      .then((j) => (j.error ? null : setBalances(j)))
      .catch(() => {});
  }, [publicKey]);

  const set = (key: string, patch: Partial<Leg>) => setLegs((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  async function waitForConfirmation(signature: string) {
    for (let i = 0; i < 45; i++) {
      const { value } = await connection.getSignatureStatuses([signature]);
      const s = value[0];
      if (s?.err) throw new Error("The swap failed onchain");
      if (s && (s.confirmationStatus === "confirmed" || s.confirmationStatus === "finalized")) return;
      await new Promise((r) => setTimeout(r, 1500));
    }
    throw new Error("Not confirmed yet. Check Solscan before retrying.");
  }

  /**
   * Buys company by company: a standard Jupiter swap per company, approved in
   * the wallet with signAndSendTransaction. Wallets block multi-transaction
   * signing requests from sites they don't know yet, so this is the path
   * Phantom and others recommend.
   */
  async function run() {
    if (!publicKey || !sendTransaction) return setVisible(true);
    setError(null);
    setPhase("working");
    const user = publicKey.toBase58();
    const todo = legs.filter((l) => l.status === "ready" || l.status === "failed");

    for (const l of todo) {
      set(l.key, { status: "building", error: undefined });
      const amount = inputAmount(l.usd, inputMint, solUsd);
      if (!amount) {
        set(l.key, { status: "failed", error: "Missing SOL price" });
        continue;
      }
      // The version picked earlier first, then the company's other versions.
      const company = COMPANY_BY_KEY.get(l.key)!;
      const best = l.route.best!.version;
      const versions = [best, ...company.versions.filter((v) => v.mint !== best.mint)];
      let built: { transaction: string; mint: string } | null = null;
      for (const v of versions) {
        try {
          const s = await swapTransactionFor({ inputMint, outputMint: v.mint, amount, user });
          built = { transaction: s.transaction, mint: v.mint };
          break;
        } catch {
          // try the next version
        }
      }
      if (!built) {
        set(l.key, { status: "failed", error: "Not tradable right now (US market hours may apply)" });
        continue;
      }

      try {
        set(l.key, { status: "built" });
        const signature = await sendTransaction(VersionedTransaction.deserialize(b64ToBytes(built.transaction)), connection);
        set(l.key, { status: "sending", sig: signature });
        await waitForConfirmation(signature);
        set(l.key, { status: "done", sig: signature });
      } catch (e) {
        const msg = String((e as Error).message || e);
        if (/reject|denied|cancel/i.test(msg)) {
          set(l.key, { status: "ready" });
          setError("You cancelled in your wallet. The rest wasn't sent.");
          break;
        }
        set(l.key, { status: "failed", error: msg.slice(0, 140) });
      }
    }
    setPhase("finished");
    onDone();
  }

  const doneLegs = legs.filter((l) => l.status === "done");
  const failedLegs = legs.filter((l) => l.status === "failed");
  // Share what was actually bought, as a Blink others can buy from.
  const ownedPicks = picks.filter((p) => doneLegs.some((l) => l.key === p.key));

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label="Buy your basket">
      <button className="absolute inset-0 bg-ink/45" onClick={phase === "working" ? undefined : onClose} aria-label="Close" />
      <div className="rise relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-[28px] bg-white p-5 shadow-[var(--shadow-pop)] sm:rounded-[28px]">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-2xl font-bold">{phase === "finished" ? (doneLegs.length ? "You own them now." : "Nothing went through") : "Own your basket"}</h3>
            <p className="text-sm text-muted">
              {phase === "finished"
                ? `${doneLegs.length} of ${buyable.length} swaps landed on Solana.`
                : `${buyable.length} swaps, ${money(total, currency, rate)} in ${payLabel}, one wallet approval per company.`}
            </p>
          </div>
          {phase !== "working" && (
            <button onClick={onClose} className="rounded-full p-2 hover:bg-paper" aria-label="Close">
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <ul className="divide-y divide-line rounded-2xl border border-line">
          {legs.map((l) => {
            const c = COMPANY_BY_KEY.get(l.key)!;
            const best = l.route.best;
            return (
              <li key={l.key} className={`flex items-center gap-3 px-3 py-2.5 ${l.status === "skipped" ? "opacity-50" : ""}`}>
                <CompanyLogo src={c.image} name={c.name} size={30} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-sm font-semibold">
                    {c.name}
                    {best && <span className="text-xs font-normal text-muted">{best.version.symbol}</span>}
                  </div>
                  <div className="text-xs text-muted">
                    {l.status === "skipped"
                      ? "No buyable version right now"
                      : best
                        ? `≈ ${fmtAmount(best.outTokens)} ${best.version.symbol}${best.costPct !== null ? ` · ${best.costPct.toFixed(2)}% cost` : ""}`
                        : ""}
                    {l.error && <span className="block text-down">{l.error}</span>}
                  </div>
                </div>
                <div className="text-right">
                  <div className="tabular text-sm font-semibold">{money(l.usd, currency, rate)}</div>
                  <LegBadge leg={l} />
                </div>
              </li>
            );
          })}
        </ul>

        {phase !== "finished" && (
          <div className="mt-4 space-y-2 text-xs">
            {publicKey && balances && (
              <p className="flex justify-between text-muted">
                <span>Your balance</span>
                <span className="tabular">
                  {fmtAmount(balances.usdc)} USDC · {fmtAmount(balances.sol)} SOL
                </span>
              </p>
            )}
            {canPayWithSol ? (
              <div className="flex items-center justify-between gap-3 rounded-xl bg-brand-soft px-3 py-2 text-brand-ink">
                <span>No USDC in this wallet, but you have enough SOL.</span>
                <button onClick={() => onPayWith(SOL_MINT)} className="shrink-0 rounded-full bg-brand px-3 py-1.5 font-semibold text-white hover:bg-brand-ink">
                  Pay with SOL instead
                </button>
              </div>
            ) : (
              short && <p className="rounded-xl bg-warn-soft px-3 py-2 text-warn">You need about {need !== null ? fmtAmount(need) : "?"} {payLabel} for this basket. Lower the amount or top up your wallet.</p>
            )}
            {lowSol && !short && <p className="rounded-xl bg-warn-soft px-3 py-2 text-warn">Keep a little SOL (about 0.005) for network fees. Jupiter covers fees for some larger swaps.</p>}
            {error && <p className="rounded-xl bg-down-soft px-3 py-2 text-down">{error}</p>}
            <p className="flex items-start gap-1.5 text-muted">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Swaps go straight from your wallet through Jupiter. OwnIt never holds your money. Tokenized shares are issued by third parties and are not available to US persons or in some countries.
            </p>
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2">
          {phase === "finished" ? (
            <>
              {doneLegs.length > 0 && (
                <a
                  href={tweetIntent(origin, ownedPicks.length ? ownedPicks : picks, true)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white"
                >
                  <Share2 className="h-4 w-4" /> Share it as a Blink on X
                </a>
              )}
              {failedLegs.length > 0 && (
                <button onClick={run} className="rounded-full border border-line px-5 py-3 text-sm font-semibold hover:border-ink">
                  Retry {failedLegs.length} failed {failedLegs.length === 1 ? "swap" : "swaps"}
                </button>
              )}
              <a href="/portfolio" className="text-center text-sm font-medium text-brand hover:underline">
                See what you own →
              </a>
            </>
          ) : (
            <button
              onClick={run}
              disabled={phase === "working" || !buyable.length}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-brand px-5 py-3.5 text-[15px] font-semibold text-white hover:bg-brand-ink disabled:opacity-50"
            >
              {phase === "working" ? (
                <>
                  <Spinner /> Working… check {wallet?.adapter.name ?? "your wallet"}
                </>
              ) : !publicKey ? (
                "Connect wallet to buy"
              ) : (
                `Buy ${buyable.length} for ${money(total, currency, rate)}`
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function LegBadge({ leg }: { leg: Leg }) {
  switch (leg.status) {
    case "building":
      return <span className="inline-flex items-center gap-1 text-[11px] text-muted"><Spinner /> preparing</span>;
    case "built":
      return <span className="text-[11px] text-muted">approve in wallet</span>;
    case "sending":
      return <span className="inline-flex items-center gap-1 text-[11px] text-brand"><Spinner /> confirming</span>;
    case "done":
      return (
        <a href={`https://solscan.io/tx/${leg.sig}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] font-medium text-up">
          <CheckCircle2 className="h-3 w-3" /> owned <ExternalLink className="h-3 w-3" />
        </a>
      );
    case "failed":
      return <span className="inline-flex items-center gap-1 text-[11px] text-down"><XCircle className="h-3 w-3" /> failed</span>;
    case "skipped":
      return <Pill className="!text-[10px]">skipped</Pill>;
    default:
      return null;
  }
}
