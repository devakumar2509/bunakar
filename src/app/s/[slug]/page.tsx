import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Logo } from "@/components/SiteHeader";
import { En, Hi, LangSwitch } from "@/components/LangSwitch";
import { MATERIAL_NAMES, PRODUCT_NAMES, inr } from "@/lib/i18n";
import { getListing } from "@/lib/server/listings";
import { listingUpi, qrSvg } from "@/lib/server/staticPage";
import { WEAVE_BY_ID } from "@/lib/weaves";
import { CopyUpi } from "./CopyUpi";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/s/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const l = await getListing(slug);
  if (!l) return { title: "Not found — Bunakar" };
  return {
    title: `${l.title.en} — by ${l.weaver.name}`,
    description: l.description.en.slice(0, 160),
    openGraph: {
      title: `${l.title.en} · ${inr(l.price)}`,
      description: `Handwoven by ${l.weaver.name}${l.weaver.village ? `, ${l.weaver.village}` : ""}. Pay the weaver directly with UPI.`,
      images: [{ url: `/api/img/${l.image}`, width: 1200, height: 1500 }],
    },
  };
}

const paras = (s: string) =>
  s
    .split(/\n{2,}/)
    .filter(Boolean)
    .map((p, i) => <p key={i}>{p}</p>);

export default async function Storefront({ params }: PageProps<"/s/[slug]">) {
  const { slug } = await params;
  const l = await getListing(slug);
  if (!l) notFound();

  const w = WEAVE_BY_ID[l.product.weave];
  const upi = listingUpi(l);
  const qr = await qrSvg(upi);
  const place = [l.weaver.village, l.weaver.district, "Odisha"].filter(Boolean).join(", ");
  const facts = [
    PRODUCT_NAMES[l.product.type].en,
    MATERIAL_NAMES[l.product.material].en,
    l.product.lengthM ? `${l.product.lengthM} m` : null,
    l.product.labourDays ? `${l.product.labourDays} days on the loom` : null,
  ].filter(Boolean);

  return (
    <div className="min-h-screen bg-paper">
      <div className="ikat-band" />
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <div className="leading-tight">
          <div className="font-display text-xl font-semibold">{l.weaver.name}&apos;s Loom</div>
          <div className="text-sm text-muted">{place}</div>
        </div>
        <Link href="/" className="flex items-center gap-2 text-xs text-muted">
          <Logo className="h-6 w-6" /> Bunakar
        </Link>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-16">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/img/${l.image}`} alt={l.title.en} className="w-full rounded-[28px] shadow-xl" />
            {l.originalImage && (
              <div className="mt-3 flex items-center gap-3 text-xs text-muted">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/img/${l.originalImage}`} alt="The weaver's original phone photo" className="h-14 w-14 rounded-lg object-cover" />
                <span>Photographed by the weaver on their phone; studio backdrop added by Bunakar.</span>
              </div>
            )}
          </div>

          <div>
            <LangSwitch>
              <div className="text-xs font-bold uppercase tracking-[0.14em] text-kumkum">
                {w.name.en} · {w.region.en.split("—")[0].trim()}
              </div>
              <En>
                <h1 className="mt-2 font-display text-3xl font-semibold leading-tight sm:text-4xl">{l.title.en}</h1>
              </En>
              <Hi>
                <h1 className="mt-2 font-display text-3xl font-semibold leading-tight sm:text-4xl">{l.title.hi}</h1>
              </Hi>
              <p className="mt-2 text-sm text-muted">{facts.join(" · ")}</p>

              <div className="mt-5 font-display text-4xl font-semibold">{inr(l.price)}</div>

              <div className="mt-4 rounded-3xl border border-line bg-card p-4">
                <div className="flex items-center gap-4">
                  <div className="h-32 w-32 flex-none overflow-hidden rounded-xl [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: qr }} />
                  <div className="min-w-0">
                    <div className="font-semibold">Pay {l.weaver.name} directly</div>
                    <p className="text-sm text-muted">Scan with any UPI app — GPay, PhonePe, Paytm, BHIM.</p>
                    <CopyUpi upiId={l.weaver.upiId} />
                  </div>
                </div>
                <a href={upi} className="mt-4 flex w-full items-center justify-center rounded-full bg-kumkum px-5 py-3 font-semibold text-white">
                  Pay {inr(l.price)} with UPI
                </a>
                <p className="mt-2 text-center text-xs text-muted">100% goes to the weaver · no middleman, no commission</p>
              </div>

              <div className="mt-6 grid gap-3 leading-relaxed">
                <En>{paras(l.description.en)}</En>
                <Hi>{paras(l.description.hi)}</Hi>
                <En>
                  <ul className="grid gap-1.5">
                    {l.highlights.en.map((h) => (
                      <li key={h} className="flex gap-2">
                        <span className="text-kumkum">◆</span>
                        {h}
                      </li>
                    ))}
                  </ul>
                </En>
                <Hi>
                  <ul className="grid gap-1.5">
                    {l.highlights.hi.map((h) => (
                      <li key={h} className="flex gap-2">
                        <span className="text-kumkum">◆</span>
                        {h}
                      </li>
                    ))}
                  </ul>
                </Hi>
              </div>
            </LangSwitch>
          </div>
        </div>

        <section className="mt-12 overflow-hidden rounded-[28px] bg-kumkum-deep text-[#f7ead2]">
          <div className="ikat-band opacity-80" />
          <div className="grid gap-8 p-6 sm:p-10 lg:grid-cols-[1fr_2fr]">
            <div>
              <div className="text-xs font-bold uppercase tracking-[0.14em] text-turmeric">The story of the weave</div>
              <h2 className="mt-2 font-display text-3xl font-semibold">{w.name.en}</h2>
              <p className="mt-1 text-lg" lang="or">
                {w.name.or}
              </p>
              <p className="mt-3 text-sm opacity-80">{w.region.en}</p>
            </div>
            <div className="grid gap-4 text-[17px] leading-relaxed">
              <div className="grid gap-3">{paras(l.story.en)}</div>
              {l.story.hi && (
                <div lang="hi" className="grid gap-3 border-t border-white/15 pt-4 opacity-90">
                  {paras(l.story.hi)}
                </div>
              )}
            </div>
          </div>
        </section>

        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <div className="rounded-3xl border border-line bg-card p-6">
            <div className="text-xs font-bold uppercase tracking-[0.14em] text-muted">Woven by</div>
            <div className="mt-1 font-display text-2xl font-semibold">{l.weaver.name}</div>
            <p className="text-muted">{place}</p>
            {l.product.labourDays && <p className="mt-3">This piece took {l.product.labourDays} days on the loom.</p>}
          </div>
          <div className="rounded-3xl border border-line bg-card p-6">
            <div className="text-xs font-bold uppercase tracking-[0.14em] text-muted">Care</div>
            <p className="mt-2">{l.care.en}</p>
            {l.care.hi && (
              <p className="mt-2 text-muted" lang="hi">
                {l.care.hi}
              </p>
            )}
          </div>
        </div>

        <footer className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6 text-sm text-muted">
          <span>
            Shop page made with Bunakar · AI cost for this listing ₹{(l.aiCostUsd * Number(process.env.USD_INR || 88)).toFixed(2)}
          </span>
          <span className="flex gap-4">
            <a className="underline" href={`https://wa.me/?text=${encodeURIComponent(`${l.title.en} — handwoven by ${l.weaver.name}`)}`} target="_blank" rel="noreferrer">
              Share on WhatsApp
            </a>
            <a className="underline" href={`/api/listings/${l.slug}/export`}>
              Download page
            </a>
          </span>
        </footer>
      </main>
    </div>
  );
}
