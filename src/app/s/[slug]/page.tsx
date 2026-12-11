import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { En, Hi, LangSwitch } from "@/components/LangSwitch";
import { IkatDiamond, Logo } from "@/components/Motifs";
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

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="grid gap-2">
      {items.map((h) => (
        <li key={h} className="flex gap-2.5">
          <IkatDiamond size={5} cell={2.4} jitter={false} className="mt-1.5 flex-none" />
          {h}
        </li>
      ))}
    </ul>
  );
}

export default async function Storefront({ params }: PageProps<"/s/[slug]">) {
  const { slug } = await params;
  const l = await getListing(slug);
  if (!l) notFound();

  const w = WEAVE_BY_ID[l.product.weave];
  const upi = listingUpi(l);
  const qr = await qrSvg(upi, "#161413");
  const place = [l.weaver.village, l.weaver.district, "Odisha"].filter(Boolean).join(", ");
  const facts = [
    PRODUCT_NAMES[l.product.type].en,
    MATERIAL_NAMES[l.product.material].en,
    l.product.lengthM ? `${l.product.lengthM} m` : null,
    l.product.labourDays ? `${l.product.labourDays} days on the loom` : null,
  ].filter(Boolean);

  return (
    <div className="min-h-screen">
      <header className="bg-kala text-kora-light">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <div className="leading-tight">
            <div className="condensed text-2xl font-extrabold uppercase">{l.weaver.name}&apos;s loom</div>
            <div className="text-sm text-kora-light/70">{place}</div>
          </div>
          <Link href="/" className="kicker flex items-center gap-2 text-kora-light/70">
            <Logo className="h-7 w-7" /> Bunakar
          </Link>
        </div>
        <div className="pasapalli-sm h-2" aria-hidden />
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-16 pt-8">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
          <div>
            <div className="border-2 border-kala bg-kora-light shadow-[10px_10px_0_0_var(--rani)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/img/${l.image}`} alt={l.title.en} className="w-full" />
            </div>
            {l.originalImage && (
              <div className="mt-6 flex items-center gap-3 text-xs text-muted">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/img/${l.originalImage}`} alt="The weaver's original phone photo" className="h-14 w-14 border-2 border-kala object-cover" />
                <span>Photographed by the weaver on their phone; studio backdrop added by Bunakar.</span>
              </div>
            )}
          </div>

          <div>
            <LangSwitch>
              <div className="kicker text-rani">
                {w.name.en} · {w.region.en.split("—")[0].trim()}
              </div>
              <En>
                <h1 className="display mt-2 text-5xl uppercase sm:text-6xl">{l.title.en}</h1>
              </En>
              <Hi>
                <h1 className="display mt-2 text-5xl sm:text-6xl">{l.title.hi}</h1>
              </Hi>
              <p className="mt-3 text-sm text-muted">{facts.join(" · ")}</p>

              <div className="display mt-5 text-6xl">{inr(l.price)}</div>

              <div className="mt-5 border-2 border-suga bg-white">
                <div className="flex items-center gap-4 p-4">
                  <div className="h-32 w-32 flex-none [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: qr }} />
                  <div className="min-w-0">
                    <div className="condensed text-xl font-extrabold uppercase">Pay {l.weaver.name} directly</div>
                    <p className="text-sm text-muted">Scan with any UPI app: GPay, PhonePe, Paytm, BHIM.</p>
                    <CopyUpi upiId={l.weaver.upiId} />
                  </div>
                </div>
                <a href={upi} className="condensed flex w-full items-center justify-center bg-suga px-5 py-3.5 text-lg font-extrabold uppercase tracking-wide text-white hover:brightness-110">
                  Pay {inr(l.price)} with UPI
                </a>
              </div>
              <p className="mt-2 text-xs text-muted">100% goes to the weaver · no middleman, no commission</p>

              <div className="mt-6 grid gap-4 text-[17px] leading-relaxed">
                <En>{paras(l.description.en)}</En>
                <Hi>{paras(l.description.hi)}</Hi>
                <En>
                  <Bullets items={l.highlights.en} />
                </En>
                <Hi>
                  <Bullets items={l.highlights.hi} />
                </Hi>
              </div>
            </LangSwitch>
          </div>
        </div>

        <section className="mt-16 border-2 border-kala bg-kala text-kora-light">
          <div className="kumbha" aria-hidden />
          <div className="grid gap-10 p-6 sm:p-10 lg:grid-cols-[1fr_2fr]">
            <div>
              <div className="kicker text-rani">The story of the weave</div>
              <div className="display mt-3 text-6xl text-kora-light/95" lang="or">
                {w.name.or}
              </div>
              <h2 className="condensed mt-2 text-2xl font-bold uppercase">{w.name.en}</h2>
              <p className="mt-3 text-sm text-kora-light/65">{w.region.en}</p>
              <IkatDiamond size={11} cell={6} className="mt-6" core="var(--kala)" />
            </div>
            <div className="grid gap-5 font-story text-[19px] leading-relaxed">
              <div className="grid gap-4">{paras(l.story.en)}</div>
              {l.story.hi && (
                <div lang="hi" className="grid gap-4 border-t border-dashed border-kora-light/30 pt-5 text-kora-light/85">
                  {paras(l.story.hi)}
                </div>
              )}
            </div>
          </div>
        </section>

        <div className="mt-8 grid gap-0 border-2 border-kala bg-kora-light md:grid-cols-2">
          <div className="p-6">
            <div className="kicker text-muted">Woven by</div>
            <div className="display mt-1 text-4xl uppercase">{l.weaver.name}</div>
            <p className="text-muted">{place}</p>
            {l.product.labourDays && <p className="mt-3">This piece took {l.product.labourDays} days on the loom.</p>}
          </div>
          <div className="border-t-2 border-kala p-6 md:border-l-2 md:border-t-0">
            <div className="kicker text-muted">Care</div>
            <p className="mt-2">{l.care.en}</p>
            {l.care.hi && (
              <p className="mt-2 text-muted" lang="hi">
                {l.care.hi}
              </p>
            )}
          </div>
        </div>

        <footer className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t-2 border-kala pt-5 text-sm text-muted">
          <span>Shop page woven with Bunakar · AI cost for this listing ₹{(l.aiCostUsd * Number(process.env.USD_INR || 88)).toFixed(2)}</span>
          <span className="flex gap-5 font-semibold text-kala">
            <a className="underline decoration-rani underline-offset-4" href={`https://wa.me/?text=${encodeURIComponent(`${l.title.en} — handwoven by ${l.weaver.name}`)}`} target="_blank" rel="noreferrer">
              Share on WhatsApp
            </a>
            <a className="underline decoration-rani underline-offset-4" href={`/api/listings/${l.slug}/export`}>
              Download page
            </a>
          </span>
        </footer>
      </main>
    </div>
  );
}
