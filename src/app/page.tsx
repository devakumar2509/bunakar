import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { inr } from "@/lib/i18n";
import { listListings } from "@/lib/server/listings";
import { WEAVE_BY_ID } from "@/lib/weaves";

export const dynamic = "force-dynamic";

const STEPS = [
  { icon: "📷", or: "ଫଟୋ ଉଠାନ୍ତୁ", en: "Snap a photo", body: "Any phone photo. The background is removed on the phone and the saree is placed on a clean studio backdrop." },
  { icon: "🎙️", or: "କହନ୍ତୁ", en: "Speak in Odia", body: "Name, village, weave, cotton or silk, days on the loom. Odia, Hindi, Bengali or English." },
  { icon: "🛍️", or: "ବିକନ୍ତୁ", en: "Sell directly", body: "English + Hindi listing with the weave's story, a fair price, and a shop page with a UPI QR." },
];

const STACK = [
  {
    name: "Prune",
    role: "AI gateway",
    body: "Every AI call goes through Prune: provider keys stay in its vault, Shield blocks prompt injection, spend caps and per-weaver cost attribution keep each listing at a fraction of a rupee.",
  },
  {
    name: "Gnani Vachana",
    role: "Indian-language voice",
    body: "Speech-to-text for Hindi, Bengali and English voice notes, and a Hindi voice that reads the listing back to the weaver before it goes live.",
  },
  {
    name: "On-device background removal",
    role: "Open-source IS-Net model",
    body: "Runs in the browser with WebAssembly, so the photo isn't uploaded just to clean it up.",
  },
  { name: "UPI", role: "Payments", body: "A upi://pay QR and deep link with the amount pre-filled. Money goes straight to the weaver's account." },
];

export default async function Home() {
  const listings = await listListings(9);
  return (
    <>
      <SiteHeader active="home" />
      <main className="flex-1">
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-12 pt-10 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-kumkum">For Sambalpuri, Bomkai &amp; all Odisha handloom weavers</p>
            <h1 className="mt-3 font-display text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl">
              From loom to listing in <span className="text-kumkum">30 seconds.</span>
            </h1>
            <p className="mt-3 text-2xl" lang="or">
              ଫଟୋ ଉଠାନ୍ତୁ · କହନ୍ତୁ · ବିକନ୍ତୁ
            </p>
            <p className="mt-4 max-w-xl text-lg text-muted">
              Weavers make beautiful sarees but lose most of the profit to middlemen because photographing, describing, pricing and listing online is hard.
              Bunakar does all four from one phone photo and a few spoken lines.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/studio" className="rounded-full bg-kumkum px-6 py-3.5 font-semibold text-white shadow-lg hover:bg-kumkum-deep">
                ✨ Open the studio
              </Link>
              <Link href="/spend" className="rounded-full border border-line px-6 py-3.5 font-semibold hover:bg-line/50">
                See what the AI costs
              </Link>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-md">
            <div className="absolute -left-2 top-6 w-[46%] -rotate-6 overflow-hidden rounded-2xl border-4 border-white shadow-xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/samples/sambalpuri-folded.jpg" alt="A phone photo of a folded saree on a chair" className="aspect-[4/5] w-full object-cover" />
              <span className="absolute bottom-2 left-2 rounded-full bg-black/60 px-2 py-0.5 text-[11px] text-white">phone photo</span>
            </div>
            <div className="ml-auto w-[72%] rotate-2 rounded-3xl border border-line bg-card p-3 shadow-2xl">
              {/* Studio shot produced by Bunakar from the phone photo on the left. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/samples/sambalpuri-studio.jpg" alt="The same saree as a studio product shot" className="aspect-[4/5] w-full rounded-2xl object-cover" />
              <div className="px-1 pb-1 pt-3">
                <div className="text-[10px] font-bold uppercase tracking-widest text-kumkum">Sambalpuri Bandha</div>
                <div className="font-display text-base font-semibold leading-tight">Handwoven Cotton Saree</div>
                <div className="mt-1 flex items-center justify-between">
                  <span className="font-display text-lg font-semibold">₹11,200</span>
                  <span className="rounded-full bg-kumkum px-2.5 py-1 text-[11px] font-semibold text-white">Pay with UPI</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-8">
          <div className="grid gap-4 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <div key={s.en} className="rounded-3xl border border-line bg-card p-6">
                <div className="flex items-center gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-kumkum/10 text-xl">{s.icon}</span>
                  <span className="text-xs font-bold text-muted">STEP {i + 1}</span>
                </div>
                <h3 className="mt-3 text-xl font-semibold" lang="or">
                  {s.or}
                </h3>
                <div className="font-medium text-muted">{s.en}</div>
                <p className="mt-2 text-[15px] leading-relaxed">{s.body}</p>
              </div>
            ))}
          </div>
        </section>

        {listings.length > 0 && (
          <section className="mx-auto max-w-6xl px-4 py-8">
            <h2 className="font-display text-2xl font-semibold">Recently opened shops</h2>
            <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3">
              {listings.map((l) => (
                <Link key={l.slug} href={`/s/${l.slug}`} className="group overflow-hidden rounded-3xl border border-line bg-card">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/api/img/${l.image}`} alt={l.title.en} className="aspect-[4/5] w-full object-cover transition group-hover:scale-[1.02]" />
                  <div className="p-3">
                    <div className="text-[11px] font-bold uppercase tracking-widest text-kumkum">{WEAVE_BY_ID[l.product.weave].name.en}</div>
                    <div className="line-clamp-2 font-medium leading-snug">{l.title.en}</div>
                    <div className="mt-1 flex items-center justify-between text-sm">
                      <span className="font-semibold">{inr(l.price)}</span>
                      <span className="truncate pl-2 text-muted">{l.weaver.name}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        <section className="mx-auto max-w-6xl px-4 py-10">
          <h2 className="font-display text-2xl font-semibold">How it&apos;s built</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {STACK.map((s) => (
              <div key={s.name} className="rounded-3xl border border-line bg-card p-6">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-lg font-semibold">{s.name}</h3>
                  <span className="text-xs font-medium uppercase tracking-wider text-muted">{s.role}</span>
                </div>
                <p className="mt-2 text-[15px] leading-relaxed">{s.body}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
      <footer className="border-t border-line py-6 text-center text-sm text-muted">
        Bunakar · ବୁଣାକାର — built at HackOdisha 6.0 · Sample photos from Wikimedia Commons (see README)
      </footer>
    </>
  );
}
