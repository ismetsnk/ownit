import type { NextRequest } from "next/server";

// The public mainnet RPC refuses many requests from browsers (403), so the
// app's Solana connection goes through this small server-side proxy, limited
// to the read methods the app and wallet adapters actually need.
const UPSTREAM = process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com";
const ALLOWED = new Set([
  "getSignatureStatuses",
  "getLatestBlockhash",
  "isBlockhashValid",
  "getBlockHeight",
  "getSlot",
  "getEpochInfo",
  "getBalance",
  "getAccountInfo",
  "getMultipleAccounts",
  "getTokenAccountsByOwner",
  "getTokenAccountBalance",
  "getFeeForMessage",
  "getMinimumBalanceForRentExemption",
  "simulateTransaction",
  "getTransaction",
  "getGenesisHash",
  "getVersion",
]);

type RpcCall = { jsonrpc: string; id: unknown; method: string; params?: unknown };

export async function POST(req: NextRequest) {
  let body: RpcCall | RpcCall[];
  try {
    body = await req.json();
  } catch {
    return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, { status: 400 });
  }
  const calls = Array.isArray(body) ? body : [body];
  if (!calls.length || calls.length > 20 || calls.some((c) => !ALLOWED.has(c?.method))) {
    return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32601, message: "Method not allowed through this proxy" } }, { status: 403 });
  }
  const res = await fetch(UPSTREAM, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  return new Response(await res.text(), { status: res.status, headers: { "content-type": "application/json", "Cache-Control": "no-store" } });
}
