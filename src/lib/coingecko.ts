// Server-only CoinGecko client. The API key never leaves the server.
import "server-only";

const KEY = process.env.COINGECKO_API_KEY;
const PLAN = (process.env.COINGECKO_PLAN || "demo").toLowerCase();
const IS_PRO = Boolean(KEY) && PLAN === "pro";

export const CG_BASE = IS_PRO ? "https://pro-api.coingecko.com/api/v3" : "https://api.coingecko.com/api/v3";
export const CG_MODE = KEY ? (IS_PRO ? "pro" : "demo") : "keyless";

function headers(): HeadersInit {
  const h: Record<string, string> = { accept: "application/json" };
  if (KEY) h[IS_PRO ? "x-cg-pro-api-key" : "x-cg-demo-api-key"] = KEY;
  return h;
}

type Entry = { value: unknown; expires: number; pending?: Promise<unknown> };
const cache = new Map<string, Entry>();

/**
 * GET a CoinGecko path with an in-memory TTL cache. Concurrent callers share
 * one request, and a stale value is served if a refresh fails, so a burst of
 * visitors costs one API call instead of many.
 */
export async function cg<T>(path: string, ttlSeconds: number): Promise<T> {
  const now = Date.now();
  const hit = cache.get(path);
  if (hit && hit.expires > now) return hit.value as T;
  if (hit?.pending) return hit.pending as Promise<T>;

  const pending = (async () => {
    let lastError: unknown;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetch(CG_BASE + path, { headers: headers(), cache: "no-store" });
        if (res.status === 429) {
          await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
          lastError = new Error("CoinGecko rate limit");
          continue;
        }
        if (!res.ok) throw new Error(`CoinGecko ${res.status} on ${path.split("?")[0]}`);
        const value = (await res.json()) as T;
        cache.set(path, { value, expires: Date.now() + ttlSeconds * 1000 });
        return value;
      } catch (e) {
        lastError = e;
      }
    }
    if (hit) {
      // Serve the stale copy rather than failing the page.
      cache.set(path, { value: hit.value, expires: Date.now() + 30_000 });
      return hit.value as T;
    }
    cache.delete(path);
    throw lastError;
  })();

  cache.set(path, { value: hit?.value, expires: hit?.expires ?? 0, pending });
  return pending;
}

export function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

/** Max addresses per /tokens/multi call: 30 on Demo, 50 on paid plans. */
export const MULTI_LIMIT = IS_PRO ? 50 : 30;
