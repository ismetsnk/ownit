export type VersionMarket = {
  /** Price per share, i.e. per scaled (UI) token amount as wallets show it. */
  priceUsd: number | null;
  /** Token-2022 scaled UI amount multiplier: raw token amount × this = shares. */
  uiMultiplier?: number;
  change24h: number | null;
  volume24h: number | null;
  marketCap: number | null;
  liquidityUsd: number | null;
  dexVolume24h: number | null;
};

export type MarketSnapshot = {
  updatedAt: string;
  source: "pro" | "demo" | "keyless";
  versions: Record<string, VersionMarket>;
};

export type HistoryPoint = [number, number];

export type Holding = { mint: string; amount: number };

export type HoldingsResponse = {
  owner: string;
  sol: number;
  usdc: number;
  holdings: Holding[];
};

/** A Jupiter Ultra order, trimmed to what the UI uses. */
export type UltraOrder = {
  inputMint: string;
  outputMint: string;
  inAmount: string;
  outAmount: string;
  priceImpact?: number;
  priceImpactPct?: string;
  inUsdValue?: number;
  outUsdValue?: number;
  feeBps?: number;
  transaction?: string | null;
  requestId: string;
  router?: string;
  errorCode?: number;
  errorMessage?: string;
  error?: string;
};
