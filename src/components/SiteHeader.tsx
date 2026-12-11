import Link from "next/link";
import { Logo } from "./Motifs";

export { Logo };

export function SiteHeader({ active }: { active?: "studio" | "spend" | "home" }) {
  const link = (href: string, label: string, key: string) => (
    <Link
      href={href}
      className={`condensed whitespace-nowrap border-2 px-3 py-1.5 text-sm font-semibold uppercase tracking-wider transition ${
        active === key ? "border-kora-light bg-kora-light text-kala" : "border-transparent text-kora-light hover:border-kora-light/60"
      }`}
    >
      {label}
    </Link>
  );
  return (
    <header className="sticky top-0 z-20 bg-kala text-kora-light">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5">
        <Link href="/" className="flex items-center gap-3">
          <Logo className="h-10 w-10 ring-1 ring-kora-light/30" />
          <span className="leading-none">
            <span className="condensed block text-2xl font-extrabold tracking-tight">BUNAKAR</span>
            <span className="block text-sm text-kora-light/70">ବୁଣାକାର</span>
          </span>
        </Link>
        <nav className="flex items-center gap-1">
          {link("/studio", "Studio", "studio")}
          {link("/spend", "Ledger", "spend")}
        </nav>
      </div>
      <div aria-hidden className="pasapalli-sm h-2" />
    </header>
  );
}
