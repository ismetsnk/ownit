import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { ShareRedirect } from "@/components/share-redirect";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** Share links: /s?p=netflix:18,openai:20&b=50 → a personal OG card, then the builder. */
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = await searchParams;
  const p = typeof sp.p === "string" ? sp.p : "";
  const count = p ? p.split(",").length : 0;
  const title = count ? `I own ${count} companies I pay every month · OwnIt` : "OwnIt: own the companies you pay";
  const image = `/api/og${p ? `?p=${encodeURIComponent(p)}` : ""}`;
  return {
    title,
    openGraph: { title, description: "Turn your subscriptions into a portfolio of tokenized shares on Solana.", images: [image] },
    twitter: { card: "summary_large_image", title, images: [image] },
  };
}

async function Marker() {
  await connection();
  return null;
}

export default function SharePage() {
  return (
    <main className="flex flex-1 items-center justify-center p-10 text-sm text-muted">
      Opening this life portfolio…
      <ShareRedirect />
      <Suspense fallback={null}>
        <Marker />
      </Suspense>
    </main>
  );
}
