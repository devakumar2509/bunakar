import Link from "next/link";

export function Logo({ className = "" }: { className?: string }) {
  // A shuttle crossing warp threads.
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={className}>
      <rect width="32" height="32" rx="9" fill="var(--kumkum)" />
      <g stroke="#f7e2b5" strokeWidth="1.6" opacity="0.55">
        <path d="M9 6v20M13 6v20M19 6v20M23 6v20" />
      </g>
      <path d="M5 17c5-4.5 17-4.5 22 0-5 4.5-17 4.5-22 0Z" fill="var(--turmeric)" />
      <circle cx="16" cy="17" r="2.2" fill="var(--kumkum)" />
    </svg>
  );
}

export function SiteHeader({ active }: { active?: "studio" | "spend" | "home" }) {
  const link = (href: string, label: string, sub: string, key: string) => (
    <Link
      href={href}
      className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium transition ${active === key ? "bg-kumkum text-white" : "text-ink hover:bg-line/60"}`}
    >
      {label}
      <span className="sr-only"> ({sub})</span>
    </Link>
  );
  return (
    <header className="sticky top-0 z-20 bg-paper/90 backdrop-blur">
      <div className="ikat-band" />
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-2.5">
          <Logo className="h-9 w-9" />
          <span className="leading-tight">
            <span className="block font-display text-xl font-semibold tracking-tight">Bunakar</span>
            <span className="block text-xs text-muted">
              ବୁଣାକାର<span className="hidden sm:inline"> · weaver&apos;s storefront</span>
            </span>
          </span>
        </Link>
        <nav className="flex items-center gap-1">
          {link("/studio", "Studio", "create a listing", "studio")}
          {link("/spend", "AI spend", "cost dashboard", "spend")}
        </nav>
      </div>
    </header>
  );
}
