"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BACKDROPS, blobToDataUrl, composeStudio, downscale, preloadBackgroundModel, removeBackground, type Backdrop } from "@/lib/client/studio";
import { MATERIAL_NAMES, MATERIALS, PRODUCT_NAMES, PRODUCT_TYPES } from "@/lib/i18n";
import { SAMPLES, type Sample } from "@/lib/samples";
import type { GenerateResult, Material, ProductType } from "@/lib/types";
import { WEAVES, type WeaveId } from "@/lib/weaves";
import { Icon, IkatDiamond } from "../Motifs";
import { Button, Card, Chip, Field, StepHeader, inputCls } from "../ui";
import { ResultPanel } from "./ResultPanel";
import { VoicePanel } from "./VoicePanel";

export type AppStatus = {
  prune: { configured: boolean; visionModel: string; textModel: string };
  gnani: { configured: boolean; sttLanguages: string[] };
  usdInr: number;
};

type Photo = {
  original: Blob;
  originalUrl: string;
  cutout: Blob | null;
  studio: Blob | null;
  studioUrl: string | null;
  phase: "working" | "done" | "failed";
  progress: number;
  stage: string;
  note?: string;
  credit?: string;
  ms?: number;
};

export type Details = {
  weaverName: string;
  village: string;
  upiId: string;
  labourDays: string;
  askingPrice: string;
  productType: ProductType | "";
  weave: WeaveId | "";
  material: Material | "";
};

const EMPTY_DETAILS: Details = { weaverName: "", village: "", upiId: "", labourDays: "", askingPrice: "", productType: "", weave: "", material: "" };
const STORE_KEY = "bunakar.weaver";

/** Remember the weaver's name/village/UPI on this phone for the next listing. */
function loadSavedWeaver(): Details {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
    if (saved) return { ...EMPTY_DETAILS, weaverName: saved.weaverName || "", village: saved.village || "", upiId: saved.upiId || "" };
  } catch {
    /* storage unavailable (private mode, blocked) */
  }
  return EMPTY_DETAILS;
}

const GEN_STEPS = [
  { at: 0, or: "ବୁଣାକୁ ଚିହ୍ନୁଛି…", en: "Reading the weave from your photo" },
  { at: 2500, or: "ଉଚିତ ଦାମ ହିସାବ…", en: "Working out a fair price" },
  { at: 3500, or: "ଇଂରାଜୀ ଓ ହିନ୍ଦୀରେ ଲେଖୁଛି…", en: "Writing the English + Hindi listing" },
  { at: 5000, or: "ବୁଣାର କାହାଣୀ…", en: "Telling the weave's story" },
];

export function Studio() {
  const [status, setStatus] = useState<AppStatus | null>(null);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [backdrop, setBackdrop] = useState<Backdrop>(BACKDROPS[0]);
  const [sample, setSample] = useState<Sample | null>(null);
  const [speechLang, setSpeechLang] = useState("or-IN");
  const [transcript, setTranscript] = useState("");
  const [details, setDetails] = useState<Details>(loadSavedWeaver);
  const [showDetails, setShowDetails] = useState(false);
  const [gen, setGen] = useState<{ phase: "idle" | "working" | "done" | "error"; startedAt?: number; ms?: number; error?: string; result?: GenerateResult }>({ phase: "idle" });
  const [now, setNow] = useState(0);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const photoToken = useRef(0);

  useEffect(() => {
    fetch("/api/status")
      .then((r) => r.json())
      .then(setStatus)
      .catch(() => setStatus(null));
    const t = setTimeout(() => void preloadBackgroundModel(), 1200);
    return () => clearTimeout(t);
  }, []);

  // Timer for the "under 30 seconds" demo moment.
  useEffect(() => {
    if (gen.phase !== "working") return;
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, [gen.phase]);

  const processPhoto = useCallback(
    async (file: Blob, credit?: string) => {
      const token = ++photoToken.current;
      const t0 = performance.now();
      setGen({ phase: "idle" });
      const original = await downscale(file, 1600);
      const originalUrl = URL.createObjectURL(original);
      setPhoto((prev) => {
        if (prev?.originalUrl) URL.revokeObjectURL(prev.originalUrl);
        if (prev?.studioUrl) URL.revokeObjectURL(prev.studioUrl);
        return { original, originalUrl, cutout: null, studio: null, studioUrl: null, phase: "working", progress: 0, stage: "Preparing", credit };
      });
      const update = (p: Partial<Photo>) => token === photoToken.current && setPhoto((prev) => (prev ? { ...prev, ...p } : prev));
      try {
        const cutout = await removeBackground(original, (progress, stage) => update({ progress, stage }));
        if (token !== photoToken.current) return;
        let shot = await composeStudio(cutout, backdrop, true);
        let note: string | undefined;
        let keepCutout: Blob | null = cutout;
        if (shot.coverage < 0.04) {
          shot = await composeStudio(original, backdrop, false);
          note = "The background was hard to separate, so the original photo was framed instead.";
          keepCutout = null;
        }
        update({ cutout: keepCutout, studio: shot.blob, studioUrl: URL.createObjectURL(shot.blob), phase: "done", note, ms: performance.now() - t0 });
      } catch (e) {
        console.error(e);
        const shot = await composeStudio(original, backdrop, false);
        update({ studio: shot.blob, studioUrl: URL.createObjectURL(shot.blob), phase: "failed", note: "Background removal isn't available on this device — framed the original photo instead.", ms: performance.now() - t0 });
      }
    },
    [backdrop],
  );

  const changeBackdrop = async (b: Backdrop) => {
    setBackdrop(b);
    if (!photo || photo.phase === "working") return;
    const shot = await composeStudio(photo.cutout ?? photo.original, b, Boolean(photo.cutout));
    setPhoto((prev) => {
      if (!prev) return prev;
      if (prev.studioUrl) URL.revokeObjectURL(prev.studioUrl);
      return { ...prev, studio: shot.blob, studioUrl: URL.createObjectURL(shot.blob) };
    });
  };

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setSample(null);
    void processPhoto(f);
  };

  const pickSample = async (s: Sample) => {
    setSample(s);
    const blob = await fetch(s.src).then((r) => r.blob());
    void processPhoto(blob, s.credit);
  };

  const saveWeaver = (d: Details) => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({ weaverName: d.weaverName, village: d.village, upiId: d.upiId }));
    } catch {
      /* ignore */
    }
  };

  const generate = async () => {
    if (!photo) return;
    const startedAt = Date.now();
    setNow(startedAt);
    setGen({ phase: "working", startedAt });
    try {
      const small = await downscale(photo.original, 768, "image/jpeg", 0.82);
      const image = await blobToDataUrl(small);
      const n = (v: string) => (v.trim() ? Number(v.replace(/[^\d]/g, "")) || null : null);
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image,
          transcript,
          speechLang,
          upiId: details.upiId || null,
          hints: {
            weaverName: details.weaverName || null,
            village: details.village || null,
            labourDays: n(details.labourDays),
            askingPrice: n(details.askingPrice),
            productType: details.productType || null,
            weave: details.weave || null,
            material: details.material || null,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong");
      const result = data as GenerateResult;
      // Fill the weaver's details from what the AI heard, without overwriting what they typed.
      setDetails((d) => ({
        ...d,
        weaverName: d.weaverName || result.analysis.weaver_name || "",
        village: d.village || result.analysis.village || "",
        labourDays: d.labourDays || (result.analysis.labour_days ? String(result.analysis.labour_days) : ""),
      }));
      setGen({ phase: "done", startedAt, ms: Date.now() - startedAt, result });
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
    } catch (e) {
      setGen({ phase: "error", error: e instanceof Error ? e.message : "Something went wrong" });
    }
  };

  const reset = () => {
    photoToken.current++;
    setPhoto(null);
    setSample(null);
    setTranscript("");
    setGen({ phase: "idle" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const elapsed = gen.phase === "working" && gen.startedAt ? now - gen.startedAt : 0;
  const stepIdx = GEN_STEPS.reduce((acc, s, i) => (elapsed >= s.at ? i : acc), 0);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-28 pt-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="kicker text-rani">Tana · Bana · Buna — warp, weft, woven</div>
          <h1 className="display mt-2 text-5xl sm:text-6xl" lang="or">
            ନୂଆ ଲିଷ୍ଟିଂ
          </h1>
          <p className="mt-2 max-w-xl text-lg text-muted">Your photo is the warp, your voice is the weft. Bunakar weaves them into a shop page with a fair price and UPI.</p>
        </div>
        <StatusPills status={status} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* ── Tana: the photo ───────────────────────────────────────── */}
        <Card>
          <StepHeader n={1} loom="Tana · the warp" or="ଫଟୋ ଉଠାନ୍ତୁ" en="Take a photo of your product" done={photo?.phase === "done" || photo?.phase === "failed"} />
          <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={onFile} />
          <input ref={galleryRef} type="file" accept="image/*" className="hidden" onChange={onFile} />

          {!photo ? (
            <div>
              <button
                onClick={() => cameraRef.current?.click()}
                className="group relative grid aspect-[4/3] w-full place-items-center border-2 border-dashed border-kala/50 bg-kora transition hover:border-rani"
              >
                <span className="grid place-items-center gap-3 text-center">
                  <span className="grid h-20 w-20 place-items-center bg-kala text-kora-light transition group-hover:bg-rani">
                    <Icon name="camera" className="h-9 w-9" />
                  </span>
                  <span className="text-2xl font-bold" lang="or">
                    ଫଟୋ ଉଠାନ୍ତୁ
                  </span>
                  <span className="text-sm text-muted">Any phone photo — a messy floor or chair is fine</span>
                </span>
              </button>
              <div className="mt-3 flex justify-center">
                <Button variant="ghost" onClick={() => galleryRef.current?.click()}>
                  <Icon name="gallery" className="h-4 w-4" /> Choose from gallery
                </Button>
              </div>
              <div className="mt-6">
                <p className="kicker mb-2 text-muted">Or try a sample</p>
                <div className="grid grid-cols-3 gap-2">
                  {SAMPLES.map((s) => (
                    <button key={s.id} onClick={() => void pickSample(s)} className="group border-2 border-kala bg-kala text-left">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={s.src} alt={s.label} className="aspect-square w-full object-cover transition group-hover:opacity-80" />
                      <span className="block truncate px-2 py-1.5 text-xs text-kora-light">{s.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <PhotoPreview photo={photo} backdrop={backdrop} onBackdrop={changeBackdrop} onRetake={() => cameraRef.current?.click()} onGallery={() => galleryRef.current?.click()} />
          )}
        </Card>

        {/* ── Bana: the voice ───────────────────────────────────────── */}
        <Card>
          <StepHeader n={2} loom="Bana · the weft" or="କହନ୍ତୁ" en="Say a few lines about it" done={transcript.trim().length > 0} />
          <VoicePanel status={status} lang={speechLang} onLang={setSpeechLang} transcript={transcript} onTranscript={setTranscript} sample={sample ?? SAMPLES[0]} />

          <button
            onClick={() => setShowDetails((v) => !v)}
            className="mt-5 flex w-full items-center justify-between border-t-2 border-kala pt-3 text-left text-sm font-semibold"
            aria-expanded={showDetails}
          >
            <span>
              <span lang="or">ଅଧିକ ବିବରଣୀ</span> · More details <span className="font-normal text-muted">(optional — filled from your voice)</span>
            </span>
            <span aria-hidden className="condensed text-lg">
              {showDetails ? "−" : "+"}
            </span>
          </button>
          {showDetails && <DetailsForm details={details} onChange={(d) => setDetails(d)} />}
        </Card>
      </div>

      {/* ── Weave it ───────────────────────────────────────────────── */}
      <div className="sticky bottom-3 z-10 mt-8 flex justify-center">
        {gen.phase === "working" ? (
          <div className="flex w-full max-w-xl items-center gap-5 border-2 border-kala bg-kora-light p-4 shadow-[6px_6px_0_0_var(--kala)]">
            <IkatDiamond size={11} cell={5} animated />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-lg font-bold" lang="or">
                  {GEN_STEPS[stepIdx].or}
                </span>
                <span className="condensed text-2xl font-extrabold tabular-nums text-rani">{(elapsed / 1000).toFixed(1)}s</span>
              </div>
              <ol className="mt-1 grid gap-0.5 text-sm">
                {GEN_STEPS.map((s, i) => (
                  <li key={s.en} className={`flex items-center gap-2 ${i <= stepIdx ? "text-kala" : "text-muted/50"}`}>
                    <span aria-hidden className={`inline-block h-2 w-2 ${i < stepIdx ? "bg-suga" : i === stepIdx ? "bg-rani" : "bg-kala/20"}`} />
                    {s.en}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        ) : (
          <Button size="lg" onClick={generate} disabled={!photo || photo.phase === "working"} className="w-full max-w-xl">
            <Icon name="weave" className="h-6 w-6" />
            <span lang="or">ବୁଣନ୍ତୁ</span> · Weave my listing
          </Button>
        )}
      </div>
      {gen.phase === "error" && <p className="mt-4 text-center text-sm font-semibold text-rani">{gen.error}</p>}

      {/* ── Buna: review + publish ──────────────────────────────────── */}
      <div ref={resultRef} className="scroll-mt-24">
        {gen.phase === "done" && gen.result && photo?.studioUrl && (
          <ResultPanel
            key={gen.startedAt}
            result={gen.result}
            genMs={gen.ms ?? 0}
            photoMs={photo.ms ?? 0}
            studioUrl={photo.studioUrl}
            originalUrl={photo.originalUrl}
            studioBlob={photo.studio!}
            originalBlob={photo.original}
            details={details}
            onDetails={(d) => {
              setDetails(d);
              saveWeaver(d);
            }}
            transcript={transcript}
            usdInr={status?.usdInr ?? 88}
            onReset={reset}
          />
        )}
      </div>
    </div>
  );
}

function StatusPills({ status }: { status: AppStatus | null }) {
  if (!status) return null;
  return (
    <div className="flex flex-wrap gap-2">
      <Chip tone={status.prune.configured ? "good" : "warn"}>{status.prune.configured ? `AI via Prune · ${status.prune.visionModel}` : "Demo mode · no Prune key"}</Chip>
      <Chip tone={status.gnani.configured ? "nila" : "default"}>{status.gnani.configured ? "Voice · Gnani Vachana" : "Voice · browser"}</Chip>
    </div>
  );
}

function PhotoPreview({
  photo,
  backdrop,
  onBackdrop,
  onRetake,
  onGallery,
}: {
  photo: Photo;
  backdrop: Backdrop;
  onBackdrop: (b: Backdrop) => void;
  onRetake: () => void;
  onGallery: () => void;
}) {
  return (
    <div>
      <div className="grid grid-cols-2 gap-3">
        <figure>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo.originalUrl} alt="Your photo" className="aspect-[4/5] w-full border-2 border-kala object-cover" />
          <figcaption className="kicker mt-1.5 text-muted">Your photo</figcaption>
        </figure>
        <figure>
          {photo.studioUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={photo.studioUrl} alt="Studio shot" className="aspect-[4/5] w-full border-2 border-kala object-cover shadow-[4px_4px_0_0_var(--rani)]" />
          ) : (
            <div className="loom-shimmer grid aspect-[4/5] w-full place-items-center border-2 border-kala p-3 text-center">
              <div className="bg-kora-light/90 p-3">
                <IkatDiamond size={9} cell={4} animated className="mx-auto" />
                <div className="mt-2 text-sm font-semibold">{photo.stage}…</div>
                {photo.progress > 0 && photo.progress < 100 && (
                  <div className="mx-auto mt-2 h-2 w-28 border border-kala bg-white">
                    <div className="h-full bg-rani transition-all" style={{ width: `${photo.progress}%` }} />
                  </div>
                )}
                <div className="mt-2 text-xs text-muted">On your phone — not uploaded</div>
              </div>
            </div>
          )}
          <figcaption className="kicker mt-1.5 text-muted">Studio shot{photo.ms ? ` · ${(photo.ms / 1000).toFixed(1)}s` : ""}</figcaption>
        </figure>
      </div>
      {photo.note && <p className="mt-3 border-l-4 border-haldi bg-haldi/10 px-3 py-2 text-xs">{photo.note}</p>}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2" role="radiogroup" aria-label="Backdrop">
          {BACKDROPS.map((b) => (
            <button
              key={b.id}
              role="radio"
              aria-checked={b.id === backdrop.id}
              title={`${b.label} · ${b.labelOr}`}
              onClick={() => onBackdrop(b)}
              disabled={photo.phase === "working"}
              className={`h-9 w-9 border-2 transition ${b.id === backdrop.id ? "border-kala shadow-[3px_3px_0_0_var(--rani)]" : "border-kala/30"}`}
              style={{ background: `radial-gradient(circle at 50% 40%, ${b.inner}, ${b.outer})` }}
            />
          ))}
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={onRetake}>
            <Icon name="camera" className="h-4 w-4" /> Retake
          </Button>
          <Button variant="ghost" onClick={onGallery} aria-label="Choose from gallery">
            <Icon name="gallery" className="h-4 w-4" />
          </Button>
        </div>
      </div>
      {photo.credit && <p className="mt-2 text-[11px] text-muted">{photo.credit}</p>}
    </div>
  );
}

function DetailsForm({ details, onChange }: { details: Details; onChange: (d: Details) => void }) {
  const set = (k: keyof Details) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => onChange({ ...details, [k]: e.target.value });
  return (
    <div className="mt-4 grid gap-3 sm:grid-cols-2">
      <Field label="ନାମ · Weaver name">
        <input className={inputCls} value={details.weaverName} onChange={set("weaverName")} placeholder="e.g. Kuni Meher" />
      </Field>
      <Field label="ଗାଁ · Village">
        <input className={inputCls} value={details.village} onChange={set("village")} placeholder="e.g. Bijepur, Bargarh" />
      </Field>
      <Field label="କେତେ ଦିନ · Days on the loom">
        <input className={inputCls} inputMode="numeric" value={details.labourDays} onChange={set("labourDays")} placeholder="e.g. 10" />
      </Field>
      <Field label="ଆପଣଙ୍କ ଦାମ · Your asking price (₹)">
        <input className={inputCls} inputMode="numeric" value={details.askingPrice} onChange={set("askingPrice")} placeholder="optional" />
      </Field>
      <Field label="Product">
        <select className={inputCls} value={details.productType} onChange={set("productType")}>
          <option value="">Let AI decide</option>
          {PRODUCT_TYPES.map((p) => (
            <option key={p} value={p}>
              {PRODUCT_NAMES[p].or} · {PRODUCT_NAMES[p].en}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Weave">
        <select className={inputCls} value={details.weave} onChange={set("weave")}>
          <option value="">Let AI decide</option>
          {WEAVES.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name.or} · {w.name.en}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Material">
        <select className={inputCls} value={details.material} onChange={set("material")}>
          <option value="">Let AI decide</option>
          {MATERIALS.map((m) => (
            <option key={m} value={m}>
              {MATERIAL_NAMES[m].or} · {MATERIAL_NAMES[m].en}
            </option>
          ))}
        </select>
      </Field>
      <Field label="UPI ID" hint="Needed to publish — buyers pay you directly">
        <input className={inputCls} value={details.upiId} onChange={set("upiId")} placeholder="name@okaxis" autoCapitalize="none" autoCorrect="off" />
      </Field>
    </div>
  );
}
