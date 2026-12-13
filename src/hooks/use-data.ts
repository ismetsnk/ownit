"use client";

import { useEffect, useState } from "react";
import type { HistoryPoint, MarketSnapshot } from "@/lib/types";

export function useMarket(refreshMs = 120_000) {
  const [data, setData] = useState<MarketSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const res = await fetch("/api/market");
        if (!res.ok) throw new Error(`market ${res.status}`);
        const json = (await res.json()) as MarketSnapshot;
        if (alive) {
          setData(json);
          setError(null);
        }
      } catch (e) {
        if (alive) setError(String(e));
      }
    };
    load();
    const id = setInterval(load, refreshMs);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [refreshMs]);
  return { market: data, error };
}

export function useFx() {
  const [fx, setFx] = useState<{ rates: Record<string, number>; solUsd: number | null }>({ rates: { usd: 1 }, solUsd: null });
  useEffect(() => {
    fetch("/api/fx")
      .then((r) => r.json())
      .then((j) => setFx({ rates: j.rates ?? { usd: 1 }, solUsd: j.solUsd ?? null }))
      .catch(() => {});
  }, []);
  return fx;
}

const historyCache = new Map<string, Promise<HistoryPoint[]>>();

/** Fetches a price history; empty or failed results are not cached so they can be retried. */
export function fetchHistory(coin: string): Promise<HistoryPoint[]> {
  if (!historyCache.has(coin)) {
    const p = fetch(`/api/history?coin=${encodeURIComponent(coin)}&days=365`)
      .then((r) => r.json())
      .then((j) => (j.prices ?? []) as HistoryPoint[])
      .catch(() => [] as HistoryPoint[])
      .then((prices) => {
        if (!prices.length) historyCache.delete(coin);
        return prices;
      });
    historyCache.set(coin, p);
  }
  return historyCache.get(coin)!;
}

export function useHistories(coins: string[]) {
  const [map, setMap] = useState<Record<string, HistoryPoint[]>>({});
  const key = coins.join(",");
  useEffect(() => {
    let alive = true;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const load = (c: string, attempt: number) => {
      fetchHistory(c).then((prices) => {
        if (!alive) return;
        if (prices.length) setMap((m) => (m[c] ? m : { ...m, [c]: prices }));
        else if (attempt < 4) timers.push(setTimeout(() => load(c, attempt + 1), 4000 * (attempt + 1)));
        else setMap((m) => ({ ...m, [c]: [] }));
      });
    };
    coins.forEach((c) => load(c, 0));
    return () => {
      alive = false;
      timers.forEach(clearTimeout);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return map;
}

export function useDebounced<T>(value: T, ms: number) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return v;
}
