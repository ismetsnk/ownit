import type { Metadata } from "next";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { Ownership } from "@/components/ownership";

export const metadata: Metadata = { title: "My ownership · OwnIt" };

export default function PortfolioPage() {
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-12">
        <Ownership />
      </main>
      <Footer />
    </>
  );
}
