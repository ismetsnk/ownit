"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { VersionedTransaction } from "@solana/web3.js";
import { CheckCircle2, ExternalLink, Zap } from "lucide-react";
import { Spinner } from "./ui";

// A small Solana Actions client: renders OwnIt's Blink and runs its chained steps.
type LinkedAction = {
  type: "transaction";
  label: string;
  href: string;
  parameters?: { name: string; label: string; type?: string; required?: boolean; min?: number; max?: number }[];
};
type ActionCard = {
  type: "action" | "completed";
  icon: string;
  title: string;
  description: string;
  label: string;
  links?: { actions: LinkedAction[] };
  error?: { message: string };
};
type Step = { message: string; signature: string };

const b64ToBytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

export function BlinkView({ p }: { p: string }) {
  const { connection } = useConnection();
  const { publicKey, sendTransaction } = useWallet();
  const { setVisible } = useWalletModal();
  const [card, setCard] = useState<ActionCard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [steps, setSteps] = useState<Step[]>([]);
  const [amount, setAmount] = useState("20");

  useEffect(() => {
    let alive = true;
    fetch(`/api/actions/portfolio?${new URLSearchParams({ p })}`)
      .then((r) => r.json())
      .then((j) => alive && (j.message && !j.type ? setError(j.message) : setCard(j)))
      .catch((e) => alive && setError(String(e)));
    return () => {
      alive = false;
    };
  }, [p]);

  async function waitForConfirmation(signature: string) {
    for (let i = 0; i < 40; i++) {
      const { value } = await connection.getSignatureStatuses([signature]);
      const s = value[0];
      if (s?.err) throw new Error("The swap failed onchain");
      if (s && (s.confirmationStatus === "confirmed" || s.confirmationStatus === "finalized")) return;
      await new Promise((r) => setTimeout(r, 1500));
    }
    throw new Error("Timed out waiting for confirmation. Check Solscan before retrying.");
  }

  async function run(action: LinkedAction) {
    if (!publicKey) return setVisible(true);
    setError(null);
    const href = action.href.replace("{amount}", encodeURIComponent(amount));
    try {
      setBusy("Preparing the swap");
      const res = await fetch(href, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ account: publicKey.toBase58() }) });
      const post = await res.json();
      if (!res.ok || !post.transaction) throw new Error(post.message || `Request failed (${res.status})`);

      setBusy("Approve in your wallet");
      const tx = VersionedTransaction.deserialize(b64ToBytes(post.transaction));
      const signature = await sendTransaction(tx, connection);

      setBusy("Confirming on Solana");
      await waitForConfirmation(signature);
      setSteps((s) => [...s, { message: post.message ?? "Swap confirmed", signature }]);

      if (post.links?.next?.type === "post") {
        setBusy("Loading the next company");
        const nextRes = await fetch(post.links.next.href, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ account: publicKey.toBase58(), signature }),
        });
        setCard(await nextRes.json());
      } else {
        setCard((c) => (c ? { ...c, type: "completed", links: undefined } : c));
      }
    } catch (e) {
      const msg = String((e as Error).message || e);
      setError(/reject|denied|cancel/i.test(msg) ? "You cancelled in your wallet. Nothing was sent." : msg);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md">
      <div className="mb-3 flex items-center justify-center gap-1.5 text-xs font-medium text-muted">
        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-[#9945ff] to-[#14f195] text-white">
          <Zap className="h-3 w-3" />
        </span>
        Solana Blink · ownit
      </div>
      <div className="overflow-hidden rounded-[28px] border border-line bg-white shadow-[var(--shadow-pop)]">
        {!card && !error ? (
          <div className="skeleton aspect-square w-full" />
        ) : card ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={card.icon} alt="" className="aspect-square w-full border-b border-line object-cover" />
        ) : null}
        <div className="p-5">
          {card && (
            <>
              <h1 className="font-display text-2xl font-bold leading-tight">{card.title}</h1>
              <p className="mt-2 text-sm leading-relaxed text-ink-2">{card.description}</p>
            </>
          )}

          {steps.length > 0 && (
            <ul className="mt-4 space-y-1.5">
              {steps.map((s) => (
                <li key={s.signature} className="flex items-start gap-2 rounded-xl bg-up-soft px-3 py-2 text-xs text-up">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span className="flex-1">{s.message}</span>
                  <a href={`https://solscan.io/tx/${s.signature}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 font-medium underline">
                    tx <ExternalLink className="h-3 w-3" />
                  </a>
                </li>
              ))}
            </ul>
          )}

          {card?.type === "action" && card.links?.actions?.length ? (
            <div className="mt-5 space-y-2">
              {(() => {
                const buttons = card.links!.actions.filter((a) => !a.parameters?.length);
                const withInput = card.links!.actions.find((a) => a.parameters?.length);
                return (
                  <>
                    <div className={`grid gap-2 ${buttons.length > 1 ? "grid-cols-3" : "grid-cols-1"}`}>
                      {buttons.map((a) => (
                        <button
                          key={a.href}
                          onClick={() => run(a)}
                          disabled={Boolean(busy)}
                          className="rounded-full bg-ink px-3 py-2.5 text-sm font-semibold text-white hover:bg-black disabled:opacity-50"
                        >
                          {a.label}
                        </button>
                      ))}
                    </div>
                    {withInput && (
                      <div className="flex gap-2">
                        <label className="flex flex-1 items-center gap-1 rounded-full border border-line px-4 text-sm focus-within:border-ink">
                          <span className="text-muted">$</span>
                          <input
                            type="number"
                            min={withInput.parameters![0].min}
                            max={withInput.parameters![0].max}
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            className="tabular w-full bg-transparent py-2.5 outline-none"
                            aria-label={withInput.parameters![0].label}
                          />
                        </label>
                        <button
                          onClick={() => run(withInput)}
                          disabled={Boolean(busy)}
                          className="rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-ink disabled:opacity-50"
                        >
                          {withInput.label}
                        </button>
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          ) : null}

          {card?.type === "completed" && (
            <Link href="/portfolio" className="mt-5 inline-flex w-full justify-center rounded-full bg-brand px-5 py-3 text-sm font-semibold text-white">
              See what you own
            </Link>
          )}

          {busy && (
            <p className="mt-3 flex items-center justify-center gap-2 text-sm text-muted">
              <Spinner className="text-brand" /> {busy}…
            </p>
          )}
          {error && <p className="mt-3 rounded-xl bg-down-soft px-3 py-2 text-xs text-down">{error}</p>}
          {!publicKey && card?.type === "action" && <p className="mt-3 text-center text-[11px] text-muted">You&apos;ll connect a Solana wallet on the first tap. Paid in SOL.</p>}
        </div>
      </div>
      <p className="mt-4 text-center text-xs text-muted">
        Want your own?{" "}
        <Link href="/#build" className="font-semibold text-ink underline underline-offset-2">
          Build your life portfolio
        </Link>
      </p>
    </div>
  );
}
