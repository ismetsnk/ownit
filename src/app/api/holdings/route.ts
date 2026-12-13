import type { NextRequest } from "next/server";
import { PublicKey } from "@solana/web3.js";
import { VERSION_BY_MINT } from "@/lib/universe";
import type { HoldingsResponse } from "@/lib/types";

const RPC = process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com";
const TOKEN_PROGRAM = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
// Read from the owner of an xStock mint on mainnet (xStocks are Token-2022 tokens).
const TOKEN_2022_PROGRAM = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";
const USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";

async function rpc<T>(method: string, params: unknown[]): Promise<T> {
  const res = await fetch(RPC, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    cache: "no-store",
  });
  const json = (await res.json()) as { result?: T; error?: { message: string } };
  if (json.error) throw new Error(json.error.message);
  return json.result as T;
}

type ParsedAccounts = {
  value: { account: { data: { parsed: { info: { mint: string; tokenAmount: { uiAmount: number | null } } } } } }[];
};

/** Tokenized-stock balances (plus SOL and USDC) of a Solana wallet, read from RPC. */
export async function GET(req: NextRequest) {
  const owner = req.nextUrl.searchParams.get("owner") ?? "";
  try {
    new PublicKey(owner);
  } catch {
    return Response.json({ error: "invalid owner" }, { status: 400 });
  }

  try {
    const [sol, legacy, t22] = await Promise.all([
      rpc<{ value: number }>("getBalance", [owner]),
      rpc<ParsedAccounts>("getTokenAccountsByOwner", [owner, { programId: TOKEN_PROGRAM }, { encoding: "jsonParsed" }]),
      rpc<ParsedAccounts>("getTokenAccountsByOwner", [owner, { programId: TOKEN_2022_PROGRAM }, { encoding: "jsonParsed" }]),
    ]);

    let usdc = 0;
    const totals = new Map<string, number>();
    for (const acc of [...legacy.value, ...t22.value]) {
      const info = acc.account.data.parsed.info;
      const amount = info.tokenAmount.uiAmount ?? 0;
      if (info.mint === USDC) usdc += amount;
      else if (VERSION_BY_MINT.has(info.mint) && amount > 0) totals.set(info.mint, (totals.get(info.mint) ?? 0) + amount);
    }

    const body: HoldingsResponse = {
      owner,
      sol: sol.value / 1e9,
      usdc,
      holdings: [...totals].map(([mint, amount]) => ({ mint, amount })),
    };
    return Response.json(body, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 502 });
  }
}
