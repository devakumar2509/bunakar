"use client";

import QRCode from "qrcode";
import { useEffect, useMemo, useState } from "react";
import { downscale } from "@/lib/client/studio";
import { speakWithBrowser } from "@/lib/client/speech";
import { weaverSummary } from "@/lib/demo";
import { MATERIAL_NAMES, PRODUCT_NAMES, inr } from "@/lib/i18n";
import type { Bi, GenerateResult, Lang } from "@/lib/types";
import { isValidVpa } from "@/lib/upi";
import { WEAVE_BY_ID } from "@/lib/weaves";
import { Button, Card, Chip, Field, StepHeader, inputCls } from "../ui";
import { BeforeAfter } from "./BeforeAfter";
import type { Details } from "./Studio";

const FEATURE_LABEL: Record<string, string> = {
  product_vision: "See the weave (vision)",
  listing_copy: "Write EN + HI copy",
  weave_story: "Weave story",
};

export function ResultPanel(props: {
  result: GenerateResult;
  genMs: number;
  photoMs: number;
  studioUrl: string;
  originalUrl: string;
  studioBlob: Blob;
  originalBlob: Blob;
  details: Details;
  onDetails: (d: Details) => void;
  transcript: string;
  usdInr: number;
  onReset: () => void;
}) {
  const { result, details, onDetails } = props;
  const a = result.analysis;
  const weave = WEAVE_BY_ID[a.weave];
  const [lang, setLang] = useState<Lang>("en");
  const [title, setTitle] = useState<Bi>(result.copy.title);
  const [description, setDescription] = useState<Bi>(result.copy.description);
  const [story, setStory] = useState<Bi>(result.story.story);
  const [price, setPrice] = useState(result.price.suggested);
  const summary = weaverSummary(a, price);
  const [showBasis, setShowBasis] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [publish, setPublish] = useState<{ phase: "idle" | "working" | "done" | "error"; slug?: string; error?: string; qr?: string; url?: string }>({ phase: "idle" });

  const liveCalls = result.calls.filter((c) => c.via === "prune");
  const totalUsd = result.calls.reduce((s, c) => s + c.costUsd, 0);
  const cacheHits = result.calls.filter((c) => c.cacheHit).length;
  const totalSeconds = (props.photoMs + props.genMs) / 1000;

  const upiOk = isValidVpa(details.upiId);
  const canPublish = upiOk && details.weaverName.trim().length > 0 && publish.phase !== "working";

  const setBi = (setter: (fn: (b: Bi) => Bi) => void) => (v: string) => setter((b) => ({ ...b, [lang]: v }));

  const listen = async () => {
    setSpeaking(true);
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: summary.hi, lang: "hi-IN" }),
      });
      if (!res.ok) throw new Error("tts unavailable");
      const url = URL.createObjectURL(await res.blob());
      const audio = new Audio(url);
      audio.onended = () => {
        URL.revokeObjectURL(url);
        setSpeaking(false);
      };
      await audio.play();
    } catch {
      speakWithBrowser(summary.hi, "hi-IN");
      setTimeout(() => setSpeaking(false), 4000);
    }
  };

  const doPublish = async () => {
    setPublish({ phase: "working" });
    try {
      const original = await downscale(props.originalBlob, 1200, "image/jpeg", 0.82);
      const form = new FormData();
      form.append("image", props.studioBlob, "studio.jpg");
      form.append("original", original, "original.jpg");
      form.append(
        "data",
        JSON.stringify({
          weaver: { name: details.weaverName.trim(), village: details.village.trim() || null, district: a.district, upiId: details.upiId.trim() },
          product: { type: a.product_type, weave: a.weave, material: a.material, colors: a.colors, motifs: a.motifs, lengthM: a.length_m, labourDays: Number(details.labourDays) || a.labour_days || null },
          title,
          description,
          story,
          highlights: result.copy.highlights,
          care: result.copy.care,
          tags: result.copy.tags,
          price,
          priceRange: { min: result.price.min, max: result.price.max },
          transcript: props.transcript || null,
          aiCostUsd: Number(totalUsd.toFixed(6)),
          aiCalls: liveCalls.length,
        }),
      );
      const res = await fetch("/api/listings", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not publish");
      const url = `${window.location.origin}${data.url}`;
      const qr = await QRCode.toDataURL(url, { margin: 1, width: 360, color: { dark: "#3b0d16", light: "#ffffff" } });
      setPublish({ phase: "done", slug: data.slug, url, qr });
    } catch (e) {
      setPublish({ phase: "error", error: e instanceof Error ? e.message : "Could not publish" });
    }
  };

  // A weaver may knowingly ask less than the fair band — warn, but let them.
  const underpriced = Boolean(a.asking_price && a.asking_price < result.price.min);
  const sliderMin = underpriced ? Math.floor(a.asking_price! / 50) * 50 : result.price.min;

  const tips = useMemo(() => a.photo_issues.filter(Boolean).slice(0, 2), [a.photo_issues]);

  return (
    <div className="mt-8 grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-kumkum px-5 py-4 text-white">
        <div>
          <div className="text-sm opacity-80">ଆପଣଙ୍କ ଲିଷ୍ଟିଂ ପ୍ରସ୍ତୁତ · Your listing is ready</div>
          <div className="font-display text-2xl font-semibold">
            Messy photo → product page in {totalSeconds.toFixed(1)} s
          </div>
        </div>
        <div className="text-right text-sm opacity-90">
          Studio photo {(props.photoMs / 1000).toFixed(1)} s · AI {(props.genMs / 1000).toFixed(1)} s
        </div>
      </div>

      {result.notice && (
        <p className={`rounded-2xl px-4 py-3 text-sm ${result.mode === "demo" ? "bg-indigo/10 text-indigo" : "bg-turmeric/20"}`}>
          {result.mode === "demo" ? "ℹ️ " : "⚠️ "}
          {result.notice}
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <Card>
          <BeforeAfter before={props.originalUrl} after={props.studioUrl} alt={title.en} />
          <div className="mt-4 flex flex-wrap gap-2">
            <Chip tone="good">
              {weave.name.or} · {weave.name.en}
              {result.mode !== "demo" && ` · ${Math.round(a.weave_confidence * 100)}%`}
            </Chip>
            <Chip>
              {MATERIAL_NAMES[a.material].en} {PRODUCT_NAMES[a.product_type].en.toLowerCase()}
            </Chip>
            <Chip>{a.complexity} work</Chip>
            {a.colors.map((c) => (
              <Chip key={c}>{c}</Chip>
            ))}
            {a.motifs.map((m) => (
              <Chip key={m} tone="indigo">
                {m}
              </Chip>
            ))}
          </div>
          {tips.length > 0 && <p className="mt-3 text-xs text-muted">Photo tip next time: {tips.join("; ")}.</p>}
        </Card>

        <Card>
          <StepHeader
            n={3}
            or="ଦେଖନ୍ତୁ ଓ ସଜାନ୍ତୁ"
            en="Check and edit your listing"
            right={
              <div className="flex rounded-full bg-line/60 p-1 text-sm" role="tablist">
                {(["en", "hi"] as Lang[]).map((l) => (
                  <button key={l} role="tab" aria-selected={lang === l} onClick={() => setLang(l)} className={`rounded-full px-3 py-1 font-medium ${lang === l ? "bg-white shadow" : "text-muted"}`}>
                    {l === "en" ? "English" : "हिन्दी"}
                  </button>
                ))}
              </div>
            }
          />
          <div className="grid gap-3" lang={lang}>
            <Field label="Title">
              <input className={`${inputCls} font-display text-lg font-semibold`} value={title[lang]} onChange={(e) => setBi(setTitle)(e.target.value)} />
            </Field>
            <Field label="Description">
              <textarea className={`${inputCls} min-h-28 leading-relaxed`} value={description[lang]} onChange={(e) => setBi(setDescription)(e.target.value)} />
            </Field>
            <Field label={lang === "en" ? "The story of the weave" : "बुनाई की कहानी"}>
              <textarea className={`${inputCls} min-h-36 leading-relaxed`} value={story[lang]} onChange={(e) => setBi(setStory)(e.target.value)} />
            </Field>
            <ul className="grid gap-1 text-sm">
              {result.copy.highlights[lang].map((h) => (
                <li key={h} className="flex gap-2">
                  <span className="text-kumkum">◆</span>
                  {h}
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-muted">ଉଚିତ ଦାମ · Fair price</h3>
          <div className="mt-2 font-display text-4xl font-semibold text-kumkum">{inr(price)}</div>
          {underpriced && (
            <p className="mt-2 rounded-xl bg-turmeric/20 px-3 py-2 text-sm">
              You asked <b>{inr(a.asking_price!)}</b> — less than the value of your own {result.price.labourDays} days of work ({inr(result.price.labourCost)}). We suggest{" "}
              <b>{inr(result.price.suggested)}</b>, but it&apos;s your choice.
            </p>
          )}
          <input
            type="range"
            min={sliderMin}
            max={result.price.max}
            step={50}
            value={price}
            onChange={(e) => setPrice(Number(e.target.value))}
            className="mt-3 w-full accent-[var(--kumkum)]"
            aria-label="Adjust price"
          />
          <div className="flex justify-between text-xs text-muted">
            <span>{inr(sliderMin)}</span>
            <span>{inr(result.price.max)}</span>
          </div>
          <p className="mt-3 text-sm">
            Covers {result.price.labourDays} days at a fair wage of {inr(result.price.dailyWage)}/day — you keep the full amount, no middleman.
          </p>
          <button onClick={() => setShowBasis((v) => !v)} className="mt-2 text-sm font-medium text-kumkum underline">
            {showBasis ? "Hide" : "How was this worked out?"}
          </button>
          {showBasis && (
            <ul className="mt-2 grid gap-1 text-xs text-muted">
              {result.price.basis.map((b) => (
                <li key={b}>• {b}</li>
              ))}
              <li>• Pricing runs on transparent rules (no AI cost); the AI only judged the craft complexity.</li>
            </ul>
          )}
        </Card>

        <Card>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-muted">ଶୁଣନ୍ତୁ · For the weaver</h3>
          <p className="mt-2 text-lg leading-relaxed" lang="or">
            {summary.or}
          </p>
          <p className="mt-1 text-sm text-muted" lang="hi">
            {summary.hi}
          </p>
          <Button variant="soft" className="mt-3" onClick={listen} disabled={speaking}>
            {speaking ? "🔊 Playing…" : "🔊 ଶୁଣନ୍ତୁ · Listen (Hindi voice)"}
          </Button>
          <p className="mt-2 text-xs text-muted">Read aloud so weavers who don&apos;t read English can confirm before publishing.</p>
        </Card>

        <Card>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-muted">AI receipt</h3>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-display text-3xl font-semibold">₹{(totalUsd * props.usdInr).toFixed(2)}</span>
            <span className="text-sm text-muted">${totalUsd.toFixed(5)}</span>
          </div>
          <p className="text-sm text-muted">
            {liveCalls.length ? `${liveCalls.length} calls via Prune` : "Offline templates (no AI cost)"}
            {cacheHits ? ` · ${cacheHits} cache hit${cacheHits > 1 ? "s" : ""}` : ""}
          </p>
          <ul className="mt-3 grid gap-1.5 text-xs">
            {result.calls.map((c, i) => (
              <li key={i} className="flex items-center justify-between gap-2">
                <span className="truncate">
                  {FEATURE_LABEL[c.feature] ?? c.feature}
                  <span className="text-muted"> · {c.via === "prune" ? c.routedModel || c.model : c.model}</span>
                </span>
                <span className="flex-none tabular-nums">
                  {c.cacheHit ? <Chip tone="good">cached</Chip> : c.costSource === "none" ? <Chip tone="warn">blocked</Chip> : `₹${(c.costUsd * props.usdInr).toFixed(3)}`}
                </span>
              </li>
            ))}
          </ul>
          <a href="/spend" className="mt-3 inline-block text-sm font-medium text-kumkum underline">
            Open AI spend dashboard →
          </a>
        </Card>
      </div>

      <Card>
        {publish.phase === "done" && publish.url ? (
          <PublishedView url={publish.url} slug={publish.slug!} qr={publish.qr!} onReset={props.onReset} />
        ) : (
          <>
            <StepHeader n={4} or="ଦୋକାନ ଖୋଲନ୍ତୁ" en="Publish your shop page with UPI payments" />
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="ନାମ · Your name">
                <input className={inputCls} value={details.weaverName} onChange={(e) => onDetails({ ...details, weaverName: e.target.value })} placeholder="e.g. Kuni Meher" />
              </Field>
              <Field label="ଗାଁ · Village">
                <input className={inputCls} value={details.village} onChange={(e) => onDetails({ ...details, village: e.target.value })} placeholder="e.g. Bijepur" />
              </Field>
              <Field label="UPI ID" hint={details.upiId && !upiOk ? "That doesn't look like a UPI ID (name@bank)" : "Buyers pay this UPI ID directly"}>
                <input
                  className={`${inputCls} ${details.upiId && !upiOk ? "border-kumkum" : ""}`}
                  value={details.upiId}
                  onChange={(e) => onDetails({ ...details, upiId: e.target.value.trim() })}
                  placeholder="name@okaxis"
                  autoCapitalize="none"
                  autoCorrect="off"
                />
              </Field>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Button size="lg" onClick={doPublish} disabled={!canPublish}>
                {publish.phase === "working" ? "Publishing…" : "🛍️ ଦୋକାନ ଖୋଲନ୍ତୁ · Publish shop page"}
              </Button>
              {!canPublish && publish.phase !== "working" && <span className="text-sm text-muted">Add your name and UPI ID to publish.</span>}
              {publish.phase === "error" && <span className="text-sm font-medium text-kumkum">{publish.error}</span>}
            </div>
          </>
        )}
      </Card>
    </div>
  );
}

function PublishedView({ url, slug, qr, onReset }: { url: string; slug: string; qr: string; onReset: () => void }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(t);
  }, [copied]);
  const share = `https://wa.me/?text=${encodeURIComponent(`Handwoven in Odisha — buy directly from the weaver: ${url}`)}`;
  return (
    <div className="grid items-center gap-6 sm:grid-cols-[auto_1fr]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={qr} alt="QR code for the shop page" className="mx-auto h-44 w-44 rounded-2xl border border-line" />
      <div>
        <div className="text-sm font-semibold uppercase tracking-wider text-leaf">✓ ଦୋକାନ ଖୋଲିଲା · Your shop page is live</div>
        <a href={`/s/${slug}`} className="mt-1 block break-all font-display text-xl font-semibold text-kumkum underline">
          {url}
        </a>
        <div className="mt-4 flex flex-wrap gap-2">
          <a href={`/s/${slug}`} className="inline-flex items-center rounded-full bg-kumkum px-4 py-2 text-sm font-semibold text-white">
            Open page
          </a>
          <a href={share} target="_blank" rel="noreferrer" className="inline-flex items-center rounded-full bg-[#1f8f4e] px-4 py-2 text-sm font-semibold text-white">
            Share on WhatsApp
          </a>
          <Button
            variant="ghost"
            onClick={() => {
              void navigator.clipboard?.writeText(url).then(() => setCopied(true));
            }}
          >
            {copied ? "Copied ✓" : "Copy link"}
          </Button>
          <a href={`/api/listings/${slug}/export`} className="inline-flex items-center rounded-full border border-line px-4 py-2 text-sm font-semibold">
            ⬇ Download page (HTML)
          </a>
          <Button variant="soft" onClick={onReset}>
            + New listing
          </Button>
        </div>
      </div>
    </div>
  );
}
