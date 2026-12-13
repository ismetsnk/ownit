"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { Wallet, LogOut } from "lucide-react";
import { Wordmark } from "./ui";
import { shortAddr } from "@/lib/format";

export function WalletButton({ className = "" }: { className?: string }) {
  const { publicKey, disconnect, connecting, wallet } = useWallet();
  const { setVisible } = useWalletModal();
  if (publicKey) {
    return (
      <button
        onClick={() => disconnect()}
        className={`group inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-2 text-sm font-medium hover:border-ink ${className}`}
        title="Disconnect"
      >
        {wallet?.adapter.icon ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={wallet.adapter.icon} alt="" className="h-4 w-4" />
        ) : (
          <Wallet className="h-4 w-4" />
        )}
        <span className="tabular">{shortAddr(publicKey.toBase58())}</span>
        <LogOut className="h-3.5 w-3.5 text-muted group-hover:text-ink" />
      </button>
    );
  }
  return (
    <button
      onClick={() => setVisible(true)}
      className={`inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-black ${className}`}
    >
      <Wallet className="h-4 w-4" />
      {connecting ? "Connecting…" : "Connect wallet"}
    </button>
  );
}

export function Header() {
  const path = usePathname();
  const link = (href: string, label: string) => (
    <Link
      href={href}
      className={`rounded-full px-3 py-1.5 text-sm font-medium ${path === href ? "bg-white text-ink shadow-[var(--shadow-card)]" : "text-ink-2 hover:text-ink"}`}
    >
      {label}
    </Link>
  );
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-paper/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
        <Link href="/" aria-label="OwnIt home">
          <Wordmark />
        </Link>
        <nav className="hidden items-center gap-1 sm:flex">
          {link("/", "Build")}
          {link("/portfolio", "My ownership")}
          {link("/how", "How it works")}
        </nav>
        <WalletButton />
      </div>
    </header>
  );
}
