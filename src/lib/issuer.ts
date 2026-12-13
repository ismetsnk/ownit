// Works out which platform issued a tokenized stock from its CoinGecko name.
// Kept dependency-free so the build script can import it too.

export type IssuerInfo = { id: string; label: string };

const RULES: [RegExp, IssuerInfo][] = [
  [/xstock/i, { id: "xstocks", label: "xStocks" }],
  [/ondo/i, { id: "ondo", label: "Ondo Global Markets" }],
  [/prestocks/i, { id: "prestocks", label: "PreStocks" }],
  [/republic/i, { id: "republic", label: "Republic" }],
  [/tessera/i, { id: "tessera", label: "Tessera" }],
  [/backpack/i, { id: "backpack", label: "Backpack Securities" }],
  [/bstock/i, { id: "bstocks", label: "bStocks" }],
  [/remora|rstock/i, { id: "remora", label: "Remora Markets" }],
];

export function issuerFromName(name: string): IssuerInfo {
  for (const [re, info] of RULES) if (re.test(name)) return info;
  return { id: "other", label: "Other issuer" };
}
