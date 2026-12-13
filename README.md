# OwnIt: own the companies you pay

**You pay Netflix, OpenAI and Starlink every month. OwnIt turns those habits into a portfolio of tokenized shares on Solana: matched from your bank statement, priced across every issuer, and bought in one signature.**

Built for the [Long Tail hackathon](https://superteam.fun/earn/hackathon/long-tail) by CoinGecko API and Superteam · Consumer Apps track.

- **Live app:** https://ownit-rust.vercel.app
- **Demo video (3 min):** _add the video link_

![OwnIt home](docs/home.png)

## What it does

1. **Reads what you pay.** Paste a bank statement, receipt or App Store email (or tap the apps you use). OwnIt finds the brands, works out the company behind each one and picks up the monthly amount: `OPENAI *CHATGPT 20.00` becomes OpenAI, `STARLINK` becomes SpaceX, `TEMU` becomes PDD Holdings. Matching runs in the browser, so nothing you paste is uploaded.
2. **Finds every tokenized version.** One company can exist as up to a dozen tokens on Solana (xStocks, Ondo Global Markets, PreStocks, Tessera, Backpack and more). OwnIt covers **68 everyday companies and 129 tokenized versions**, including pre-IPO OpenAI, Anthropic, SpaceX, Polymarket, Kalshi and Oura.
3. **Picks the one you can actually buy, at the lowest cost.** It ranks versions by onchain liquidity from CoinGecko, then gets a live Jupiter Ultra quote for your exact amount and keeps the cheapest (price impact plus fee). It also explains when a token is only quoted during US market hours.
4. **Splits your budget like your spending.** $50 split by what you pay each company (or equally), with a $1 floor so a $3 iCloud plan still counts next to a $120 Starlink bill.
5. **Buys the whole basket with one signature.** One Jupiter Ultra swap per company, signed together with `signAllTransactions`, landed by Jupiter. OwnIt never holds funds.
6. **Shows what your subscriptions could have been worth.** A what-if replays a year of daily CoinGecko prices: the same monthly money, used to buy the company instead of only paying it.
7. **Shows what you own.** "My ownership" reads any wallet's tokenized shares (Token and Token-2022) and groups them by the company behind them.

| Paste a statement | Life portfolio |
| --- | --- |
| ![Paste a bank statement](docs/paste.png) | ![Life portfolio](docs/portfolio.png) |

| Compare every version of a company |
| --- |
| ![SpaceX has 5 tokenized versions on Solana; the cheapest costs 0.18% to buy, the most expensive 8.44%](docs/versions.png) |

## How CoinGecko API is used

CoinGecko is the data layer of the whole product: discovery, pricing, liquidity, history and currency.

| Endpoint | What OwnIt does with it |
| --- | --- |
| `/coins/markets?category=tokenized-stock` and `category=tokenized-pre-ipo-stocks` | Discover every tokenized share and pre-IPO token (build step, `npm run universe`) |
| `/coins/list?include_platform=true` | Get each token's **Solana mint**, so it can be quoted, bought and recognised in wallets |
| `/coins/markets?ids=…` | Price, 24h change, market cap and volume for every version (cached 2 min) |
| `/onchain/networks/solana/tokens/multi/{mints}` | Onchain price, **pool liquidity** and DEX volume on Solana: used to rank which version to buy first (cached 10 min) |
| `/coins/{id}/market_chart` | A year of daily prices for the subscription what-if replay (cached 6 h) |
| `/simple/price` | Show everything in the user's currency (TRY, EUR, INR, NGN, BRL…) and price SOL |

The key stays on the server: the browser only talks to OwnIt's own `/api/*` routes, which add the key, cache responses in memory and at the CDN, and serve the last good copy if CoinGecko rate-limits. CoinGecko data is credited wherever it is shown.

## How Solana is used

- **Wallets:** Solana Wallet Adapter with Wallet Standard, so Phantom, Solflare, Backpack and others are detected automatically.
- **Swaps:** [Jupiter Ultra](https://dev.jup.ag/docs/ultra) builds one `VersionedTransaction` per company (USDC or SOL in, tokenized share out). The user signs the whole basket in one wallet prompt (`signAllTransactions`), and Ultra lands each swap.
- **Best execution across issuers:** real Ultra quotes decide which mint to buy. xStocks trade in onchain pools 24/7; some issuers are quoted by Jupiter's RFQ market makers only while US markets are open, which OwnIt detects and explains.
- **Balances:** `getTokenAccountsByOwner` for both the Token and **Token-2022** programs (xStocks are Token-2022), matched against the 129 known mints.
- **Mints and decimals** are read from the chain (`getMultipleAccounts`) when the token list is built.

## Run it locally

Requirements: Node.js 20 or newer.

```bash
git clone <this repo>
cd ownit
npm install
cp .env.example .env.local     # then paste your CoinGecko API key
npm run dev                    # http://localhost:3000
```

| Variable | Required | Notes |
| --- | --- | --- |
| `COINGECKO_API_KEY` | Recommended | A free Demo key works. Without one, the app falls back to CoinGecko's keyless public API, which is heavily rate-limited. |
| `COINGECKO_PLAN` | No | `demo` (default) or `pro`. |
| `SOLANA_RPC_URL` / `NEXT_PUBLIC_SOLANA_RPC_URL` | No | A private RPC such as Helius. Defaults to the public mainnet RPC. |
| `NEXT_PUBLIC_SITE_URL` | No | Public URL, used for share cards. |

To refresh the list of companies and tokenized versions from CoinGecko:

```bash
npm run universe
```

To try buying, connect a wallet with a little USDC (or SOL) and about 0.005 SOL for fees. To try "My ownership" without a wallet, look up any public Solana address.

## Project structure

```
scripts/build-universe.ts   CoinGecko + Solana RPC → src/data/universe.json
src/data/companies.ts       68 companies: brand aliases, typical monthly spend, category
src/lib/engine.ts           brand detection, version ranking, budget split, what-if replay
src/lib/jupiter.ts          Jupiter Ultra order/execute
src/lib/coingecko.ts        server-only CoinGecko client with caching
src/app/api/*               market, history, fx, holdings, share image
src/components/*            builder, picker, versions drawer, buy flow, ownership
```

## Built during the hackathon

Everything in this repository was written from scratch during the Long Tail build window (December 2026).

## Disclaimer

OwnIt is software, not a broker or adviser. Swaps are signed by the user and executed by Jupiter. Tokenized shares are issued by third parties under their own terms, may not carry shareholder rights, and are not available to US persons or in some other countries. Pre-IPO tokens are especially illiquid and risky. Nothing here is investment advice.

## License

MIT
