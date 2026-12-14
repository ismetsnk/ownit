import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { UNIVERSE } from "@/lib/universe";

export const metadata: Metadata = { title: "How it works · OwnIt" };

const STEPS = [
  {
    t: "1. Read what you pay",
    d: "Paste a bank statement, receipt or App Store email, or tap the apps you use. Brand matching runs in your browser: \"OPENAI *CHATGPT\" becomes OpenAI, \"STARLINK\" becomes SpaceX, \"TEMU\" becomes PDD Holdings. Nothing you paste is uploaded.",
  },
  {
    t: "2. Find every tokenized version",
    d: "One company can exist as many tokens on Solana: xStocks, Ondo Global Markets, PreStocks, Tessera, Backpack and more. OwnIt maps them from CoinGecko's tokenized-stock and pre-IPO categories, with each token's Solana mint.",
  },
  {
    t: "3. Pick the one you can actually buy, cheapest",
    d: "For each company it ranks versions by onchain liquidity from CoinGecko, then asks Jupiter Ultra for a real quote at your exact amount. It keeps the lowest cost (price impact plus fee), and tells you when a token only trades during US market hours.",
  },
  {
    t: "4. Split your budget like your spending",
    d: "Your budget is split by what you pay each company (or equally), with a $1 floor so small subscriptions still count.",
  },
  {
    t: "5. Buy the whole basket, one approval per company",
    d: "Jupiter builds one standard swap per company and your wallet approves and sends each one on Solana, the way wallets recommend. Your funds never pass through OwnIt.",
  },
  {
    t: "6. See it, share it",
    d: "\"My ownership\" groups the tokenized shares in any wallet by the company behind them. The what-if card replays a year of CoinGecko prices: what your subscriptions would be worth if they had bought shares instead.",
  },
];

const DATA = [
  ["/coins/markets?category=tokenized-stock & tokenized-pre-ipo-stocks", "Find every tokenized share and pre-IPO token"],
  ["/coins/list?include_platform=true", "Each token's Solana mint address"],
  ["/coins/markets?ids=…", "Price, 24h change, market cap and volume for every version"],
  ["/onchain/networks/solana/tokens/multi/{mints}", "Onchain price, pool liquidity and DEX volume on Solana"],
  ["/coins/{id}/market_chart", "A year of daily prices for the subscription what-if"],
  ["/simple/price", "Show everything in your currency (TRY, EUR, INR, NGN…)"],
];

export default function HowPage() {
  const versions = UNIVERSE.reduce((a, c) => a + c.versions.length, 0);
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-14">
        <h1 className="font-display text-5xl font-bold">How OwnIt works</h1>
        <p className="mt-3 max-w-2xl text-lg text-ink-2">
          {UNIVERSE.length} companies people pay every day, {versions} tokenized versions on Solana, one basket. Here is everything that happens between your bank statement and your wallet.
        </p>
        <ol className="mt-10 grid gap-4 sm:grid-cols-2">
          {STEPS.map((s) => (
            <li key={s.t} className="rounded-[var(--radius-card)] border border-line bg-white p-5 shadow-[var(--shadow-card)]">
              <h2 className="font-display text-xl font-bold">{s.t}</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-2">{s.d}</p>
            </li>
          ))}
        </ol>

        <h2 className="mt-14 font-display text-3xl font-bold">CoinGecko data behind it</h2>
        <div className="mt-4 overflow-hidden rounded-[var(--radius-card)] border border-line bg-white">
          {DATA.map(([e, d], i) => (
            <div key={e} className={`grid gap-1 px-5 py-3 sm:grid-cols-[1.2fr_1fr] ${i ? "border-t border-line" : ""}`}>
              <code className="break-all font-mono text-xs text-brand-ink">{e}</code>
              <span className="text-sm text-ink-2">{d}</span>
            </div>
          ))}
        </div>

        <h2 className="mt-14 font-display text-3xl font-bold">What you actually own</h2>
        <p className="mt-3 text-ink-2">
          Tokenized shares are issued by third parties. Each issuer has its own structure and terms: some are backed one-to-one by shares held with a custodian, pre-IPO tokens give
          exposure to private companies through the issuer&apos;s own vehicle. They usually don&apos;t carry voting rights and aren&apos;t available to US persons or in some other
          countries. OwnIt shows the issuer of every token and links to it on Solscan, so you can check before you buy.
        </p>
        <Link href="/#build" className="mt-8 inline-flex rounded-full bg-ink px-6 py-3.5 font-semibold text-white">
          Build my life portfolio
        </Link>
      </main>
      <Footer />
    </>
  );
}
