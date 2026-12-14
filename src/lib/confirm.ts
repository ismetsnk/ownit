import type { Connection } from "@solana/web3.js";

export class OnchainError extends Error {}

/**
 * Polls a sent transaction until it is confirmed. RPC hiccups are retried
 * instead of being reported as a failed swap: once the wallet has sent a
 * transaction, only an onchain error means it failed.
 */
export async function waitForSignature(connection: Connection, signature: string, tries = 45): Promise<"confirmed" | "unknown"> {
  for (let i = 0; i < tries; i++) {
    try {
      const { value } = await connection.getSignatureStatuses([signature], { searchTransactionHistory: true });
      const s = value[0];
      if (s?.err) throw new OnchainError("The swap failed onchain");
      if (s && (s.confirmationStatus === "confirmed" || s.confirmationStatus === "finalized")) return "confirmed";
    } catch (e) {
      if (e instanceof OnchainError) throw e;
    }
    await new Promise((r) => setTimeout(r, 1500));
  }
  return "unknown";
}
