import { Wordmark } from "./ui";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-line bg-white/50">
      <div className="mx-auto grid max-w-6xl gap-6 px-5 py-10 text-sm text-muted md:grid-cols-[1fr_2fr]">
        <div>
          <Wordmark className="text-ink" />
          <p className="mt-2">Own the companies you pay.</p>
          <p className="mt-4 text-xs">
            Market data by{" "}
            <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer" className="font-medium text-ink underline underline-offset-2">
              CoinGecko API
            </a>
            . Swaps by{" "}
            <a href="https://jup.ag" target="_blank" rel="noreferrer" className="font-medium text-ink underline underline-offset-2">
              Jupiter
            </a>
            . Built on Solana.
          </p>
        </div>
        <p className="text-xs leading-relaxed">
          OwnIt is software, not a broker or adviser, and never holds your funds: every swap is signed by you and executed by Jupiter on Solana. Tokenized shares are
          issued by third parties (such as xStocks, Ondo Global Markets, PreStocks and others), track a company&apos;s shares under each issuer&apos;s own terms, may not
          carry shareholder rights, and are not available to US persons or in some other countries. Pre-IPO tokens are especially illiquid and risky. Prices can fall.
          Nothing here is investment advice.
        </p>
      </div>
    </footer>
  );
}
