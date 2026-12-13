import universeJson from "@/data/universe.json";
import { COMPANIES, type Company } from "@/data/companies";

export type Version = {
  coinId: string;
  symbol: string;
  name: string;
  issuer: string;
  issuerLabel: string;
  mint: string;
  image: string;
  decimals: number;
};

export type CompanyWithVersions = Company & { versions: Version[]; image: string };

const raw = universeJson as { generatedAt: string; companies: Record<string, Version[]> };

export const UNIVERSE_GENERATED_AT = raw.generatedAt;

/** Companies that have at least one tokenized version on Solana. */
export const UNIVERSE: CompanyWithVersions[] = COMPANIES.filter((c) => raw.companies[c.key]?.length).map((c) => {
  const versions = raw.companies[c.key];
  const image = versions.find((v) => v.issuer === "xstocks")?.image ?? versions[0].image;
  return { ...c, versions, image };
});

const ISSUER_ORDER = ["xstocks", "prestocks", "backpack", "tessera", "ondo", "bstocks", "remora", "republic", "other"];

/** A representative ticker for static UI (before live prices load): prefers 24/7 DEX-traded issuers. */
export function displayVersion(c: CompanyWithVersions) {
  return [...c.versions].sort((a, b) => ISSUER_ORDER.indexOf(a.issuer) - ISSUER_ORDER.indexOf(b.issuer))[0];
}

export const COMPANY_BY_KEY =new Map(UNIVERSE.map((c) => [c.key, c]));
export const VERSION_BY_MINT = new Map(UNIVERSE.flatMap((c) => c.versions.map((v) => [v.mint, { ...v, companyKey: c.key }] as const)));
export const ALL_MINTS = [...VERSION_BY_MINT.keys()];
