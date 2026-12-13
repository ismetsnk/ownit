import type { Metadata } from "next";
import { Suspense } from "react";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { BlinkView } from "@/components/blink-view";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/**
 * A shared life portfolio: /s?p=netflix:18,openai:20. Blink-aware clients
 * unfurl it as a Solana Action (see /actions.json); in a browser it renders
 * the same Blink here, so anyone can buy the basket.
 */
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = await searchParams;
  const p = typeof sp.p === "string" ? sp.p : "";
  const count = p ? p.split(",").length : 0;
  const title = count ? `Own the ${count} companies I pay every month · OwnIt` : "OwnIt: own the companies you pay";
  const image = `/api/og${p ? `?p=${encodeURIComponent(p)}` : ""}`;
  return {
    title,
    openGraph: { title, description: "Buy the same basket of tokenized shares on Solana, right from this link.", images: [image] },
    twitter: { card: "summary_large_image", title, images: [image] },
  };
}

async function SharedBlink({ searchParams }: Props) {
  const sp = await searchParams;
  const p = typeof sp.p === "string" ? sp.p : "";
  return <BlinkView p={p} />;
}

export default function SharePage({ searchParams }: Props) {
  return (
    <>
      <Header />
      <main className="hero-glow flex-1 px-5 py-12">
        <Suspense fallback={<div className="skeleton mx-auto aspect-[3/4] w-full max-w-md rounded-[28px]" />}>
          <SharedBlink searchParams={searchParams} />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
