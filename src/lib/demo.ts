/**
 * Offline templates. Used when no Prune key is configured (demo mode) and
 * as graceful degradation when Prune blocks a call (spend cap, Shield) —
 * the weaver is never left without a listing.
 */
import { MATERIAL_NAMES, PRODUCT_NAMES, inr, normaliseDigits } from "./i18n";
import type { Analysis, Copy, Material, ProductType, Story } from "./types";
import { WEAVE_BY_ID, guessWeave, type WeaveId } from "./weaves";

export type Hints = {
  transcript?: string | null;
  productType?: ProductType | null;
  material?: Material | null;
  weave?: WeaveId | null;
  weaverName?: string | null;
  village?: string | null;
  labourDays?: number | null;
  askingPrice?: number | null;
};

const has = (t: string, words: string[]) => words.some((w) => t.includes(w.normalize("NFC")));
/** Indic letters aren't "word" characters for \b, so end words with an explicit lookahead. */
const END = "(?=[\\s।,.!?]|$)";

export function parseSpokenHints(input: string): Partial<Analysis> {
  const raw = normaliseDigits(input.normalize("NFC"));
  const t = raw.toLowerCase();
  const out: Partial<Analysis> = {};

  if (has(t, ["ତସର", "tussar", "tasar", "तसर"])) out.material = "tussar";
  else if (has(t, ["ପାଟ", "silk", "pata", "रेशम", "रेशमी", "পাট", "সিল্ক"])) out.material = "silk";
  else if (has(t, ["କପା", "ସୂତା", "cotton", "suti", "सूती", "कॉटन", "সুতি"])) out.material = "cotton";

  if (has(t, ["ଶାଢ଼ୀ", "ଶାଢ଼ି", "ଶାଢୀ", "saree", "sari", "साड़ी", "साडी", "শাড়ি"])) out.product_type = "saree";
  else if (has(t, ["ଓଢ଼ଣୀ", "dupatta", "दुपट्टा"])) out.product_type = "dupatta";
  else if (has(t, ["stole", "ଷ୍ଟୋଲ", "स्टोल"])) out.product_type = "stole";

  const w = guessWeave(t);
  if (w) out.weave = w;

  const days = t.match(/(\d{1,3})\s*(ଦିନ|दिन|দিন|din|days?)/);
  if (days) out.labour_days = Number(days[1]);

  const price =
    t.match(/(?:₹|rs\.?|inr)\s*(\d[\d,]{2,})/) ||
    t.match(/(\d[\d,]{2,})\s*(?:ଟଙ୍କା|टका|रुपये|रुपए|रुपया|টাকা|rupees?|rs)/);
  if (price) out.asking_price = Number(price[1].replace(/,/g, ""));

  const name =
    raw.match(/ମୋ\s+ନାମ\s+([^\s।,.]+(?:\s+[^\s।,.]+)?)/) ||
    raw.match(/मेरा\s+नाम\s+([^\s।,.]+(?:\s+[^\s।,.]+)?)/) ||
    raw.match(/my name is\s+([A-Za-z]+(?:\s+[A-Za-z]+)?)/i);
  if (name) out.weaver_name = name[1].replace(/\s+(ଅଟେ|है|हैं)$/, "").trim();

  const village =
    raw.match(new RegExp(`([^\\s।,.]+)ରୁ${END}`)) || raw.match(/from\s+([A-Za-z]+)/i) || raw.match(new RegExp(`([^\\s।,.]+)\\s+से${END}`));
  if (village) out.village = village[1];

  return out;
}

export function demoAnalysis(h: Hints): Analysis {
  const spoken = h.transcript ? parseSpokenHints(h.transcript) : {};
  const weave = h.weave ?? spoken.weave ?? "sambalpuri_bandha";
  return {
    product_type: h.productType ?? spoken.product_type ?? "saree",
    weave,
    weave_confidence: h.weave ? 1 : spoken.weave ? 0.7 : 0.3,
    material: h.material ?? spoken.material ?? "cotton",
    colors: [],
    motifs: WEAVE_BY_ID[weave].motifs.slice(0, 2).map((m) => m.split(" (")[0]),
    complexity: weave === "other" ? "simple" : "medium",
    weaver_name: h.weaverName || spoken.weaver_name || null,
    village: h.village || spoken.village || null,
    district: null,
    labour_days: h.labourDays ?? spoken.labour_days ?? null,
    asking_price: h.askingPrice ?? spoken.asking_price ?? null,
    length_m: null,
    photo_issues: [],
  };
}

export function demoCopy(a: Analysis, price: number): Copy {
  const w = WEAVE_BY_ID[a.weave];
  const p = PRODUCT_NAMES[a.product_type];
  const m = MATERIAL_NAMES[a.material];
  const who = a.weaver_name || "a master weaver";
  const whoHi = a.weaver_name || "एक कुशल बुनकर";
  const colors = a.colors.length ? ` in ${a.colors.slice(0, 3).join(", ")}` : "";
  const motifs = a.motifs.length ? `, featuring ${a.motifs.slice(0, 3).join(", ")} motifs` : "";
  const isSilk = a.material === "silk" || a.material === "tussar";

  return {
    title: {
      en: `${w.name.en} Handwoven ${m.en} ${p.en}`,
      hi: `${w.name.hi} हथकरघा ${m.hi} ${p.hi}`,
    },
    description: {
      en: `A handwoven ${m.en.toLowerCase()} ${p.en.toLowerCase()}${colors} from the ${w.name.en} tradition of ${w.region.en}${motifs}. Woven by ${who}${a.labour_days ? ` over ${a.labour_days} days` : ""} on a traditional loom — no two pieces are exactly alike.`,
      hi: `${w.region.hi} की ${w.name.hi} परंपरा में हाथ से बुनी गई ${m.hi} ${p.hi}। इसे ${whoHi} ने${a.labour_days ? ` ${a.labour_days} दिनों में` : ""} पारंपरिक करघे पर बुना है — हर टुकड़ा अपने आप में अनोखा है।`,
    },
    highlights: {
      en: ["Handwoven on a traditional loom", `Authentic ${w.name.en} craft`, "Bought directly from the weaver — no middleman"],
      hi: ["पारंपरिक करघे पर हाथ से बुना", `असली ${w.name.hi} कारीगरी`, "सीधे बुनकर से — कोई बिचौलिया नहीं"],
    },
    care: isSilk
      ? {
          en: "Dry clean for the first few washes. Store folded in soft muslin, away from direct sunlight. Iron on low heat.",
          hi: "शुरुआती धुलाई ड्राई क्लीन कराएँ। मलमल में लपेटकर, धूप से दूर रखें। कम ताप पर इस्त्री करें।",
        }
      : {
          en: "Hand wash separately in cold water with mild soap. Dry in shade. Iron on medium heat.",
          hi: "ठंडे पानी में हल्के साबुन से अलग हाथ से धोएँ। छाँव में सुखाएँ। मध्यम ताप पर इस्त्री करें।",
        },
    tags: ["handloom", "odisha", w.id.replace(/_/g, "-"), a.material, a.product_type, "direct-from-weaver"],
    weaver_summary_or: weaverSummary(a, price).or,
    weaver_summary_hi: weaverSummary(a, price).hi,
  };
}

/**
 * What the weaver hears/reads back before publishing. Templated (not AI) so
 * the price is always exactly the one on screen, even after the slider moves.
 */
export function weaverSummary(a: Pick<Analysis, "weave" | "product_type">, price: number): { or: string; hi: string } {
  const w = WEAVE_BY_ID[a.weave];
  const p = PRODUCT_NAMES[a.product_type];
  return {
    or: `ଆପଣଙ୍କ ${w.name.or} ${p.or} ପାଇଁ ଉଚିତ ଦାମ ${inr(price)}। ଆପଣଙ୍କ ଦୋକାନ ପୃଷ୍ଠା ପ୍ରସ୍ତୁତ।`,
    hi: `${w.name.hi} ${p.hi} के लिए उचित दाम ${inr(price)} है। आपका दुकान पेज तैयार है।`,
  };
}

export function demoStory(weave: WeaveId): Story {
  const w = WEAVE_BY_ID[weave];
  return {
    story: {
      en: `${w.technique} ${w.notes.join(" ")}`,
      hi: w.storyHi,
    },
  };
}

/** Personal closing line added to every story (live and offline). */
export function personalLine(a: Pick<Analysis, "weaver_name" | "village" | "labour_days">): { en: string; hi: string } | null {
  if (!a.weaver_name) return null;
  return {
    en: `This piece was woven by ${a.weaver_name}${a.village ? ` in ${a.village}` : ""}${a.labour_days ? ` over ${a.labour_days} days` : ""}.`,
    hi: `इसे ${a.weaver_name} ने${a.village ? ` ${a.village} में` : ""}${a.labour_days ? ` ${a.labour_days} दिनों में` : ""} बुना है।`,
  };
}
