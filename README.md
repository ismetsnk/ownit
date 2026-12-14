# OwnIt: own the companies you pay

**You pay Netflix, OpenAI and Starlink every month. OwnIt turns those habits into a portfolio of tokenized shares on Solana: matched from your bank statement, priced across every issuer, and bought straight from your wallet.**

Built for the [Long Tail hackathon](https://superteam.fun/earn/hackathon/long-tail) by CoinGecko API and Superteam · Consumer Apps track.

- **Live app:** https://ownit-rust.vercel.app
- **Demo video (2:52):** https://youtu.be/Ab0pVT6zX6Y (includes a real purchase on Solana mainnet with Phantom)

![OwnIt home](docs/home.png)

## What it does

1. **Reads what you pay, from a screenshot.** Drop (or Ctrl+V) a screenshot of your phone's subscriptions screen, snap a receipt, or paste a bank statement. OwnIt reads the image on your device with in-browser OCR (Tesseract.js, WebAssembly), finds the brands, the company behind each one and the amount: `ChatGPT Plus $20.00/month` becomes OpenAI, `STARLINK` becomes SpaceX, `TEMU` becomes PDD Holdings. It understands `₺229,99`, `€10,99`, `1.245,50 TL`, and turns yearly prices into monthly ones. Nothing you upload or paste leaves the browser.
2. **Finds every tokenized version.** One company can exist as up to a dozen tokens on Solana (xStocks, Ondo Global Markets, PreStocks, Tessera, Backpack and more). OwnIt covers **68 everyday companies and 129 tokenized versions**, including pre-IPO OpenAI, Anthropic, SpaceX, Polymarket, Kalshi and Oura.
3. **Picks the one you can actually buy, at the lowest cost.** It ranks versions by onchain liquidity from CoinGecko, then gets a live Jupiter Ultra quote for your exact amount and keeps the cheapest (price impact plus fee). It also explains when a token is only quoted during US market hours.
4. **Splits your budget like your spending.** $50 split by what you pay each company (or equally), with a $1 floor so a $3 iCloud plan still counts next to a $120 Starlink bill.
5. **Buys the whole basket from your wallet.** One standard Jupiter swap per company, each approved and sent by the wallet (`signAndSendTransaction`, the method Phantom recommends; batch signing requests are blocked by wallets on sites they do not know yet). OwnIt never holds funds.
6. **Shows what your subscriptions could have been worth.** A what-if replays a year of daily CoinGecko prices: the same monthly money, used to buy the company instead of only paying it.
7. **Turns your portfolio into a Solana Blink.** Every life portfolio is a spec-compliant Solana Action (`/actions.json` + `/api/actions/portfolio`). Share the link and anyone can buy the same basket in SOL: a $10 / $25 / $50 card, then one chained transaction per company (action chaining), ending with a "You own them now" card. Companies that aren't tradable at that moment (US market hours) are skipped and explained. Blink-aware clients unfurl the link; in any browser it opens OwnIt's own Blink page.
8. **Shows what you own.** "My ownership" reads any wallet's tokenized shares (Token and Token-2022) and groups them by the company behind them.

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
- **Swaps:** [Jupiter Ultra](https://dev.jup.ag/docs/ultra) quotes every version at your exact amount to pick the cheapest; the [Jupiter Swap API](https://dev.jup.ag/docs/swap) then builds one `VersionedTransaction` per company (USDC or SOL in, tokenized share out), which the wallet approves and sends.
- **Best execution across issuers:** real Ultra quotes decide which mint to buy. xStocks trade in onchain pools 24/7; some issuers are quoted by Jupiter's RFQ market makers only while US markets are open, which OwnIt detects and explains.
- **Blinks (Solana Actions):** `GET /api/actions/portfolio?p=…` returns the Action card (icon, title, $10/$25/$50 buttons and a custom amount); `POST` returns an unsigned SOL → tokenized-share swap from the Jupiter Swap API for the next company, with `links.next` pointing at `/api/actions/portfolio/next`, which returns the next company's button or a `completed` card. CORS, `X-Action-Version` and `X-Blockchain-Ids` headers follow the spec, and `/actions.json` maps share links (`/s?p=…`) to the Action. Every step was verified by simulating the built transactions for a real mainnet wallet (`simulateTransaction`).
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
src/lib/jupiter.ts          Jupiter Ultra order/execute (in-app basket buys)
src/lib/ocr.ts              in-browser OCR for screenshots and receipt photos
src/lib/actions.ts, blink.ts  Solana Actions helpers and Blink routing
src/app/api/actions/*       the Blink: card, chained swap steps, completion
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
