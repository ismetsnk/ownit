// Builds src/data/universe.json: every tokenized version of each curated
// company that exists on Solana, with its mint and decimals.
// Run: node scripts/build-universe.ts   (Node 23.6+ strips the types)

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { COMPANIES } from "../src/data/companies.ts";
import { issuerFromName } from "../src/lib/issuer.ts";

function loadEnv() {
  for (const f of [".env.local", ".env"]) {
    if (!existsSync(f)) continue;
    for (const line of readFileSync(f, "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  }
}
loadEnv();

const KEY = process.env.COINGECKO_API_KEY;
const PLAN = (process.env.COINGECKO_PLAN || "demo").toLowerCase();
const BASE = KEY && PLAN === "pro" ? "https://pro-api.coingecko.com/api/v3" : "https://api.coingecko.com/api/v3";
const HEADERS: Record<string, string> = { accept: "application/json" };
if (KEY) HEADERS[PLAN === "pro" ? "x-cg-pro-api-key" : "x-cg-demo-api-key"] = KEY;
const RPC = process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function cg<T>(path: string): Promise<T> {
  for (let attempt = 0; attempt < 6; attempt++) {
    const res = await fetch(BASE + path, { headers: HEADERS });
    if (res.status === 429) {
      const wait = 15000 * (attempt + 1);
      console.log(`  429 on ${path}, waiting ${wait / 1000}s`);
      await sleep(wait);
      continue;
    }
    if (!res.ok) throw new Error(`${res.status} ${path}: ${await res.text()}`);
    return (await res.json()) as T;
  }
  throw new Error(`gave up on ${path}`);
}

type MarketRow = { id: string; symbol: string; name: string; image: string; total_volume: number | null };
type ListRow = { id: string; platforms: Record<string, string> };

async function main() {
  console.log(`CoinGecko: ${BASE} (${KEY ? PLAN + " key" : "keyless"})`);
  const rows: MarketRow[] = [];
  for (const cat of ["tokenized-stock", "tokenized-pre-ipo-stocks"]) {
    for (let page = 1; page <= 4; page++) {
      const data = await cg<MarketRow[]>(`/coins/markets?vs_currency=usd&category=${cat}&per_page=250&page=${page}`);
      rows.push(...data);
      console.log(`  ${cat} p${page}: ${data.length}`);
      await sleep(KEY ? 800 : 4000);
      if (data.length < 250) break;
    }
  }
  const list = await cg<ListRow[]>("/coins/list?include_platform=true");
  const solMint = new Map<string, string>();
  for (const c of list) if (c.platforms?.solana) solMint.set(c.id, c.platforms.solana);

  const seen = new Set<string>();
  const onSolana = rows.filter((r) => {
    if (seen.has(r.id) || !solMint.has(r.id)) return false;
    seen.add(r.id);
    return true;
  });
  console.log(`tokenized assets on Solana: ${onSolana.length}`);

  const byCompany: Record<string, { coinId: string; symbol: string; name: string; issuer: string; issuerLabel: string; mint: string; image: string; decimals?: number }[]> = {};
  const unmatched: string[] = [];
  for (const r of onSolana) {
    const company = COMPANIES.find((c) => new RegExp(c.match, "i").test(r.name));
    if (!company) {
      unmatched.push(`${r.name} (vol ${Math.round(r.total_volume ?? 0)})`);
      continue;
    }
    const iss = issuerFromName(r.name);
    (byCompany[company.key] ||= []).push({
      coinId: r.id,
      symbol: r.symbol.toUpperCase(),
      name: r.name,
      issuer: iss.id,
      issuerLabel: iss.label,
      mint: solMint.get(r.id)!,
      image: r.image,
    });
  }

  // Decimals straight from the mint accounts on Solana.
  const all = Object.values(byCompany).flat();
  for (let i = 0; i < all.length; i += 100) {
    const batch = all.slice(i, i + 100);
    const res = await fetch(RPC, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getMultipleAccounts", params: [batch.map((b) => b.mint), { encoding: "jsonParsed" }] }),
    });
    const json = (await res.json()) as { result: { value: ({ data: { parsed?: { info?: { decimals?: number } } }; owner: string } | null)[] } };
    json.result.value.forEach((acc, j) => {
      const d = acc?.data?.parsed?.info?.decimals;
      if (typeof d === "number") batch[j].decimals = d;
    });
  }
  const missing = all.filter((v) => v.decimals === undefined);
  if (missing.length) console.log("no decimals for:", missing.map((m) => m.name).join(", "));

  const companiesOut: typeof byCompany = {};
  for (const c of COMPANIES) {
    const versions = (byCompany[c.key] || []).filter((v) => v.decimals !== undefined);
    if (versions.length) companiesOut[c.key] = versions;
    else console.log(`!! no Solana versions for ${c.name}`);
  }
  writeFileSync(
    "src/data/universe.json",
    JSON.stringify({ generatedAt: new Date().toISOString(), companies: companiesOut }, null, 2) + "\n",
  );
  console.log(`wrote ${Object.keys(companiesOut).length} companies, ${Object.values(companiesOut).flat().length} versions`);
  console.log(`unmatched (${unmatched.length}):\n  ` + unmatched.join("\n  "));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
