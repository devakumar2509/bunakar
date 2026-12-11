import Link from "next/link";
import { Icon, IkatDiamond } from "@/components/Motifs";
import { SiteHeader } from "@/components/SiteHeader";
import { inr } from "@/lib/i18n";
import { listListings } from "@/lib/server/listings";
import { WEAVE_BY_ID } from "@/lib/weaves";

export const dynamic = "force-dynamic";

const LOOM = [
  {
    term: "Tana",
    meaning: "the warp",
    or: "ଫଟୋ ଉଠାନ୍ତୁ",
    en: "Snap a photo",
    body: "Any phone photo, on any floor or chair. The background is removed on the phone itself and the cloth is set on a clean studio backdrop.",
  },
  {
    term: "Bana",
    meaning: "the weft",
    or: "କହନ୍ତୁ",
    en: "Speak in Odia",
    body: "Your name, your village, the weave, cotton or silk, and how many days it took on the loom. Odia, Hindi, Bengali or English.",
  },
  {
    term: "Buna",
    meaning: "the woven cloth",
    or: "ବିକନ୍ତୁ",
    en: "Sell directly",
    body: "An English + Hindi listing with the story of your weave, a fair price, and a shop page with a UPI QR. The money comes straight to you.",
  },
];

const STACK = [
  { name: "Prune", role: "AI gateway", body: "Every AI call goes through Prune. Provider keys stay in its vault, Shield blocks prompt injection, and spend caps plus per-weaver cost keep each listing at a few paise." },
  { name: "Gnani Vachana", role: "Indian-language voice", body: "Speech-to-text for Hindi, Bengali and English voice notes, and a Hindi voice that reads the listing back before it goes live." },
  { name: "On-device cut-out", role: "Open-source IS-Net", body: "Runs in the browser with WebAssembly. The photo isn't uploaded just to clean it up." },
  { name: "UPI", role: "Payments", body: "A upi://pay QR and deep link with the amount filled in. No gateway, no commission." },
];

export default async function Home() {
  const listings = await listListings(9);
  return (
    <>
      <SiteHeader active="home" />
      <main className="flex-1">
        {/* ── Hero on the loom ────────────────────────────────────── */}
        <section className="relative overflow-hidden bg-kala text-kora-light">
          <div
            aria-hidden
            className="absolute inset-0 opacity-60"
            style={{ backgroundImage: "repeating-linear-gradient(90deg, rgba(236,231,220,0.06) 0 1px, transparent 1px 9px)" }}
          />
          <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pb-14 pt-12 lg:grid-cols-[1.15fr_1fr]">
            <div>
              <p className="kicker text-rani">For the weavers of Bargarh · Sonepur · Sambalpur · Nuapatna</p>
              <div className="display mt-4 select-none text-[22vw] leading-[0.8] text-kora-light sm:text-[9.5rem]" lang="or" aria-hidden>
                ବୁଣାକାର
              </div>
              <h1 className="display mt-5 text-5xl uppercase sm:text-6xl">
                From loom to listing
                <br />
                in <span className="text-rani">30 seconds</span>
              </h1>
              <p className="mt-5 max-w-xl text-lg text-kora-light/80">
                Weavers make beautiful sarees but lose most of the profit to middlemen, because photographing, describing, pricing and listing online is hard. Bunakar does
                all four from one phone photo and a few spoken lines.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/studio" className="btn-print condensed inline-flex items-center gap-2 border-2 border-kora-light bg-kora-light px-6 py-4 text-lg font-extrabold uppercase tracking-wide text-kala">
                  <Icon name="weave" className="h-6 w-6" /> Open the studio
                </Link>
                <Link href="/spend" className="condensed inline-flex items-center gap-2 border-2 border-kora-light/60 px-6 py-4 text-lg font-bold uppercase tracking-wide hover:border-kora-light">
                  See what the AI costs
                </Link>
              </div>
            </div>

            <figure className="relative mx-auto w-full max-w-md">
              <div className="grid grid-cols-[0.8fr_1fr] items-end gap-0">
                <div className="relative z-0 -mr-6 mb-10 border-2 border-kora-light/70">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/samples/sambalpuri-folded.jpg" alt="A phone photo of a folded saree on a chair" className="aspect-[4/5] w-full object-cover grayscale-[35%]" />
                  <span className="kicker absolute left-0 top-0 bg-kala px-2 py-1 text-kora-light">Phone photo</span>
                </div>
                <div className="relative z-10 border-2 border-kora-light bg-kora-light shadow-[8px_8px_0_0_var(--rani)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/samples/sambalpuri-studio.jpg" alt="The same saree as a studio product shot" className="aspect-[4/5] w-full object-cover" />
                  <div className="pasapalli-sm h-2" />
                  <div className="px-3 pb-3 pt-2 text-kala">
                    <div className="kicker text-rani">Sambalpuri Bandha</div>
                    <div className="condensed text-lg font-bold leading-tight">Handwoven Cotton Saree</div>
                    <div className="mt-1 flex items-center justify-between">
                      <span className="display text-2xl">₹11,200</span>
                      <span className="kicker bg-suga px-2 py-1 text-white">Pay · UPI</span>
                    </div>
                  </div>
                </div>
              </div>
              <figcaption className="mt-4 text-xs text-kora-light/60">Real output: the left photo went into Bunakar, the right card came out.</figcaption>
            </figure>
          </div>
          <div className="kumbha" aria-hidden />
        </section>

        {/* ── Tana · Bana · Buna ──────────────────────────────────── */}
        <section className="mx-auto max-w-6xl px-4 py-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="display text-4xl uppercase sm:text-5xl">
              Tana · Bana · <span className="text-rani">Buna</span>
            </h2>
            <p className="max-w-md text-muted">On a loom, the warp and the weft become cloth. In Bunakar, your photo and your voice become a shop.</p>
          </div>
          <div className="mt-8 grid gap-0 border-2 border-kala md:grid-cols-3">
            {LOOM.map((s, i) => (
              <div key={s.term} className={`bg-kora-light p-6 ${i > 0 ? "border-t-2 border-kala md:border-l-2 md:border-t-0" : ""}`}>
                <div className="flex items-center justify-between">
                  <span className="display text-6xl text-kala/15">0{i + 1}</span>
                  <IkatDiamond size={7} cell={4} color={i === 2 ? "var(--rani)" : i === 1 ? "var(--nila)" : "var(--kala)"} core="var(--kora-light)" />
                </div>
                <div className="kicker mt-3 text-rani">
                  {s.term} · {s.meaning}
                </div>
                <h3 className="mt-1 text-2xl font-bold" lang="or">
                  {s.or}
                </h3>
                <div className="font-semibold text-muted">{s.en}</div>
                <p className="mt-3 text-[15px] leading-relaxed">{s.body}</p>
              </div>
            ))}
          </div>
        </section>

        {listings.length > 0 && (
          <section className="mx-auto max-w-6xl px-4 pb-14">
            <div className="flex items-end justify-between gap-4 border-b-2 border-kala pb-3">
              <h2 className="display text-4xl uppercase">The haat</h2>
              <span className="kicker text-muted" lang="or">
                ହାଟ · shops opened with Bunakar
              </span>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-5 md:grid-cols-3">
              {listings.map((l) => (
                <Link key={l.slug} href={`/s/${l.slug}`} className="group border-2 border-kala bg-kora-light transition hover:shadow-[5px_5px_0_0_var(--rani)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/api/img/${l.image}`} alt={l.title.en} className="aspect-[4/5] w-full object-cover" />
                  <div className="pasapalli-sm h-2" />
                  <div className="p-3">
                    <div className="kicker text-rani">{WEAVE_BY_ID[l.product.weave].name.en}</div>
                    <div className="condensed line-clamp-2 text-lg font-bold leading-tight">{l.title.en}</div>
                    <div className="mt-1 flex items-center justify-between text-sm">
                      <span className="display text-xl">{inr(l.price)}</span>
                      <span className="truncate pl-2 text-muted">{l.weaver.name}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        <section className="border-y-2 border-kala bg-kora-light">
          <div className="mx-auto max-w-6xl px-4 py-14">
            <h2 className="display text-4xl uppercase">What it&apos;s woven from</h2>
            <div className="mt-6 grid gap-0 border-2 border-kala sm:grid-cols-2">
              {STACK.map((s, i) => (
                <div key={s.name} className={`p-6 ${i % 2 === 1 ? "sm:border-l-2 sm:border-kala" : ""} ${i > 0 ? "border-t-2 border-kala" : ""} ${i === 1 ? "sm:border-t-0" : ""}`}>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="condensed text-2xl font-extrabold uppercase">{s.name}</h3>
                    <span className="kicker text-muted">{s.role}</span>
                  </div>
                  <p className="mt-2 text-[15px] leading-relaxed">{s.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
      <footer className="bg-kala text-kora-light">
        <div className="pasapalli-sm h-2" />
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-kora-light/70">
          <span>
            <span lang="or">ବୁଣାକାର</span> · Bunakar — built at HackOdisha 6.0
          </span>
          <span>Sample photos: Wikimedia Commons (see README)</span>
        </div>
      </footer>
    </>
  );
}
