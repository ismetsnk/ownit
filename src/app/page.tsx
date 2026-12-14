import { Header } from "@/components/header";
import { Builder } from "@/components/builder";
import { Footer } from "@/components/footer";
import { UNIVERSE, displayVersion } from "@/lib/universe";
import { ArrowDown } from "lucide-react";

const HERO_KEYS = ["openai", "netflix", "apple", "spacex", "anthropic", "amazon", "spotify", "starbucks", "tesla", "nvidia", "uber", "mcdonalds"];

export default function Home() {
  const versions = UNIVERSE.reduce((a, c) => a + c.versions.length, 0);
  const issuers = new Set(UNIVERSE.flatMap((c) => c.versions.map((v) => v.issuer))).size;
  const hero = HERO_KEYS.map((k) => UNIVERSE.find((c) => c.key === k)).filter((c): c is NonNullable<typeof c> => Boolean(c));

  return (
    <>
      <Header />
      <main className="flex-1">
        <section className="hero-glow relative overflow-hidden border-b border-line">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 sm:py-20 lg:grid-cols-[1.15fr_1fr]">
            <div className="rise">
              <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-white/80 px-3 py-1 text-xs font-medium text-ink-2">
                <span className="h-1.5 w-1.5 rounded-full bg-up" /> Live on Solana · tokenized shares from {issuers} issuers
              </p>
              <h1 className="font-display text-5xl font-extrabold leading-[0.95] sm:text-7xl">
                You pay them
                <br />
                every month.
                <br />
                <span className="relative inline-block">
                  <span className="relative z-10">Now own them.</span>
                  <span className="absolute inset-x-0 bottom-1 z-0 h-4 rounded-sm bg-lime sm:bottom-2 sm:h-6" aria-hidden />
                </span>
              </h1>
              <p className="mt-6 max-w-xl text-lg text-ink-2">
                Netflix, ChatGPT, Starlink, your morning coffee. OwnIt reads what you pay, finds the company behind each one, and buys you a slice of all of them as
                tokenized shares on Solana. One basket, straight from your wallet.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a href="#build" className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3.5 text-[15px] font-semibold text-white hover:bg-black">
                  Build my life portfolio <ArrowDown className="h-4 w-4" />
                </a>
                <span className="text-sm text-muted">
                  <span className="tabular font-semibold text-ink">{UNIVERSE.length}</span> companies · <span className="tabular font-semibold text-ink">{versions}</span> tokenized versions
                </span>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-md" aria-hidden>
              <div className="float rounded-[28px] border border-line bg-white p-5 shadow-[var(--shadow-pop)]">
                <div className="mb-3 flex items-center justify-between text-xs text-muted">
                  <span>You pay</span>
                  <span>You own</span>
                </div>
                <div className="space-y-2">
                  {hero.slice(0, 5).map((c, i) => (
                    <div key={c.key} className="flex items-center gap-3 rounded-2xl bg-paper px-3 py-2.5" style={{ animationDelay: `${i * 80}ms` }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={c.image} alt="" className="h-8 w-8 rounded-full border border-line bg-white" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold">{c.uses.split(",")[0]}</div>
                        <div className="text-[11px] text-muted">{c.monthly ? `$${c.monthly}/mo` : "every day"}</div>
                      </div>
                      <span className="text-muted">→</span>
                      <div className="text-right">
                        <div className="text-sm font-semibold">{c.name}</div>
                        <div className="text-[11px] text-muted">{displayVersion(c).symbol}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="absolute -bottom-9 -right-4 hidden rotate-[3deg] rounded-2xl bg-ink px-4 py-3 text-white shadow-[var(--shadow-pop)] sm:block">
                <div className="text-[10px] uppercase tracking-wider text-white/60">Pre-IPO, onchain</div>
                <div className="font-display text-lg font-bold">OpenAI · SpaceX · Anthropic</div>
              </div>
            </div>
          </div>

          <div className="border-t border-line/70 bg-white/40">
            <div className="mx-auto flex max-w-6xl gap-6 overflow-hidden px-5 py-4">
              {hero.map((c) => (
                <span key={c.key} className="flex shrink-0 items-center gap-2 text-sm font-semibold text-ink-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.image} alt="" className="h-5 w-5 rounded-full" />
                  {c.name}
                </span>
              ))}
            </div>
          </div>
        </section>

        <Builder />
      </main>
      <Footer />
    </>
  );
}
