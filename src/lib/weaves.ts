/**
 * Grounding knowledge for Odisha handloom weaves.
 *
 * The LLM gets these notes as context so the "cultural story" it writes is
 * anchored in facts instead of invented. Keep entries short, factual and
 * free of precise dates/claims we cannot verify. Review with weaver
 * cooperatives before production use.
 */

export type WeaveId =
  | "sambalpuri_bandha"
  | "pasapalli"
  | "bomkai"
  | "kotpad"
  | "berhampuri_patta"
  | "habaspuri"
  | "khandua"
  | "other";

export type Weave = {
  id: WeaveId;
  name: { en: string; hi: string; or: string };
  region: { en: string; hi: string };
  technique: string;
  /** Short Hindi story line used by offline templates. */
  storyHi: string;
  motifs: string[];
  notes: string[];
  /** Words a weaver may say (Odia script, Hindi, romanised) to name this weave. */
  aliases: string[];
};

export const WEAVES: Weave[] = [
  {
    id: "sambalpuri_bandha",
    name: { en: "Sambalpuri Bandha", hi: "संबलपुरी बंधा", or: "ସମ୍ବଲପୁରୀ ବନ୍ଧ" },
    region: {
      en: "Western Odisha — Bargarh, Sambalpur, Subarnapur (Sonepur), Boudh",
      hi: "पश्चिमी ओडिशा — बरगढ़, संबलपुर, सुबर्णपुर (सोनपुर), बौध",
    },
    technique:
      "Bandha (tie-and-dye ikat): warp and/or weft yarns are tied and dyed in sections before weaving, so the pattern appears as the cloth is woven. Double ikat pieces align both sets of yarns.",
    storyHi: "संबलपुरी बंधा में धागों को बुनाई से पहले ही हिस्सों में बाँधकर रंगा जाता है, ताकि करघे पर बुनते-बुनते डिज़ाइन उभर आए। शंख, चक्र और फूल जैसे रूपांकन पश्चिमी ओडिशा की आस्था और जीवन को दर्शाते हैं।",
    motifs: ["shankha (conch)", "chakra (wheel)", "phula (flower)", "fish", "deer", "rudraksha"],
    notes: [
      "Each motif is planned on the yarn before a single thread is woven — a mistake in tying shows in the finished cloth.",
      "Sambalpuri Bandha sarees and fabrics carry a Geographical Indication (GI) tag.",
      "Worn at weddings, festivals such as Nuakhai, and everyday life across western Odisha.",
    ],
    aliases: ["sambalpuri", "bandha", "ସମ୍ବଲପୁରୀ", "ବନ୍ଧ", "संबलपुरी", "बंधा", "ikat"],
  },
  {
    id: "pasapalli",
    name: { en: "Pasapalli", hi: "पसापल्ली", or: "ପାସାପଲ୍ଲି" },
    region: { en: "Western Odisha (Sambalpuri family)", hi: "पश्चिमी ओडिशा (संबलपुरी परिवार)" },
    technique:
      "A Sambalpuri ikat style with a checkerboard body inspired by the board of the traditional 'pasa' (dice) game, usually in two strongly contrasting colours.",
    storyHi: "पसापल्ली का चौखाना डिज़ाइन पारंपरिक 'पासा' खेल की बिसात से प्रेरित है। ये खाने छपाई से नहीं, बल्कि बाँधकर रंगे गए धागों से बनते हैं।",
    motifs: ["pasa checkerboard", "contrast borders"],
    notes: ["The checks are formed by tie-dyed yarn, not printed — the edges have the soft ikat 'blur'."],
    aliases: ["pasapalli", "ପାସାପଲ୍ଲି", "पसापल्ली", "checkerboard"],
  },
  {
    id: "bomkai",
    name: { en: "Bomkai (Sonepuri)", hi: "बोमकाई (सोनपुरी)", or: "ବୋମକାଇ" },
    region: {
      en: "Named after Bomkai village in Ganjam; today woven widely in Subarnapur (Sonepur)",
      hi: "गंजाम के बोमकाई गाँव से नाम; आज सुबर्णपुर (सोनपुर) में बड़े पैमाने पर बुना जाता है",
    },
    technique:
      "Extra-weft (supplementary weft) weaving: motifs are raised into the cloth thread by thread on the loom, often combined with ikat in the body and a contrasting border and pallu.",
    storyHi: "बोमकाई की बुनाई में अतिरिक्त बाने से रूपांकन धागा-धागा करके कपड़े में उभारे जाते हैं। मंदिर के शिखर जैसा किनारा और मछली के रूपांकन इसकी पहचान हैं।",
    motifs: ["temple-spire border (kumbha)", "fish (macha)", "rudraksha", "lotus", "tribal figures"],
    notes: [
      "The serrated 'kumbha' border is said to echo temple spires.",
      "Bomkai sarees and fabrics carry a Geographical Indication (GI) tag.",
    ],
    aliases: ["bomkai", "bomkei", "ବୋମକାଇ", "बोमकाई", "sonepuri", "ସୋନପୁରୀ"],
  },
  {
    id: "kotpad",
    name: { en: "Kotpad", hi: "कोटपाड", or: "କୋଟପାଡ଼" },
    region: { en: "Kotpad, Koraput district (southern Odisha)", hi: "कोटपाड, कोरापुट जिला (दक्षिणी ओडिशा)" },
    technique:
      "Woven by tribal Mirgan weavers with cotton dyed using natural dyes from the roots of the aal tree (Indian madder family), giving deep maroon and brown tones on off-white.",
    storyHi: "कोटपाड के मिरगान आदिवासी बुनकर आल पेड़ की जड़ों से बने प्राकृतिक रंगों से सूत रंगते हैं, जिससे गहरे मैरून और भूरे रंग आते हैं।",
    motifs: ["axe", "fish", "crab", "temple", "bow"],
    notes: ["Kotpad handloom fabric carries a Geographical Indication (GI) tag.", "Natural dyeing can take weeks of repeated soaking and drying."],
    aliases: ["kotpad", "କୋଟପାଡ଼", "कोटपाड", "natural dye"],
  },
  {
    id: "berhampuri_patta",
    name: { en: "Berhampuri Patta", hi: "बरहमपुरी पट्टा", or: "ବ୍ରହ୍ମପୁରୀ ପାଟ" },
    region: { en: "Berhampur, Ganjam district", hi: "बरहमपुर, गंजाम जिला" },
    technique: "Pure silk (patta) saree with a dense, contrasting temple (phoda kumbha) border.",
    storyHi: "बरहमपुरी पट्टा शुद्ध रेशम की साड़ी है, जिसका घना मंदिर-किनारा (फोड़ा कुंभ) दक्षिणी ओडिशा के उत्सवों की शान है।",
    motifs: ["phoda kumbha temple border", "butis"],
    notes: ["Prized as a ceremonial silk across southern Odisha.", "Berhampuri Patta carries a Geographical Indication (GI) tag."],
    aliases: ["berhampuri", "brahmapuri", "ବ୍ରହ୍ମପୁରୀ", "ବ୍ରହ୍ମପୁର", "बरहमपुरी"],
  },
  {
    id: "habaspuri",
    name: { en: "Habaspuri", hi: "हबसपुरी", or: "ହାବସପୁରୀ" },
    region: { en: "Kalahandi district (western Odisha)", hi: "कालाहांडी जिला (पश्चिमी ओडिशा)" },
    technique: "Cotton weave with extra-weft and ikat motifs drawn from Kondh tribal art.",
    storyHi: "हबसपुरी बुनाई में कालाहांडी की कंध आदिवासी कला से प्रेरित कुंभ, मछली और फूलों के रूपांकन बुने जाते हैं।",
    motifs: ["kumbha (temple)", "fish", "flower", "tribal figures"],
    notes: ["Habaspuri handloom carries a Geographical Indication (GI) tag."],
    aliases: ["habaspuri", "ହାବସପୁରୀ", "हबसपुरी", "kalahandi"],
  },
  {
    id: "khandua",
    name: { en: "Khandua (Nuapatna)", hi: "खंडुआ (नुआपटना)", or: "ଖଣ୍ଡୁଆ" },
    region: { en: "Nuapatna and Maniabandha, Cuttack district", hi: "नुआपटना और मनियाबंधा, कटक जिला" },
    technique: "Silk ikat; some pieces have verses of the Gita Govinda woven into the cloth.",
    storyHi: "खंडुआ रेशमी इकत है; कुछ खंडुआ वस्त्रों में गीत गोविंद के श्लोक बुने जाते हैं और यह पुरी के भगवान जगन्नाथ से जुड़ा है।",
    motifs: ["Gita Govinda text", "elephant", "lion", "flower creepers"],
    notes: ["Khandua silk is closely associated with offerings to Lord Jagannath at Puri."],
    aliases: ["khandua", "ଖଣ୍ଡୁଆ", "खंडुआ", "nuapatna", "ନୂଆପାଟଣା"],
  },
  {
    id: "other",
    name: { en: "Odisha Handloom", hi: "ओडिशा हथकरघा", or: "ଓଡ଼ିଶା ହସ୍ତତନ୍ତ" },
    region: { en: "Odisha", hi: "ओडिशा" },
    technique: "Handwoven on a traditional loom.",
    storyHi: "ओडिशा के हथकरघा वस्त्र पीढ़ियों से चली आ रही बुनकर परंपरा का हिस्सा हैं — हर टुकड़ा हाथ की मेहनत की छोटी-छोटी पहचान लिए होता है।",
    motifs: [],
    notes: ["Every handloom piece carries small irregularities that mark it as made by hand, not machine."],
    aliases: [],
  },
];

export const WEAVE_BY_ID: Record<WeaveId, Weave> = Object.fromEntries(
  WEAVES.map((w) => [w.id, w]),
) as Record<WeaveId, Weave>;

export function isWeaveId(v: unknown): v is WeaveId {
  return typeof v === "string" && v in WEAVE_BY_ID;
}

/** Cheap keyword match used in demo mode and as a sanity check on the LLM. */
export function guessWeave(text: string): WeaveId | null {
  // NFC so precomposed and decomposed nukta letters (e.g. ଢ଼) compare equal.
  const t = text.normalize("NFC").toLowerCase();
  // Pasapalli before Sambalpuri: it is a Sambalpuri sub-style.
  for (const id of ["pasapalli", "bomkai", "kotpad", "berhampuri_patta", "habaspuri", "khandua", "sambalpuri_bandha"] as WeaveId[]) {
    if (WEAVE_BY_ID[id].aliases.some((a) => t.includes(a.normalize("NFC").toLowerCase()))) return id;
  }
  return null;
}

/** Compact text block for prompts. */
export function weaveBrief(id: WeaveId): string {
  const w = WEAVE_BY_ID[id];
  return [
    `Weave: ${w.name.en}`,
    `Region: ${w.region.en}`,
    `Technique: ${w.technique}`,
    w.motifs.length ? `Typical motifs: ${w.motifs.join(", ")}` : "",
    ...w.notes.map((n) => `Note: ${n}`),
  ]
    .filter(Boolean)
    .join("\n");
}
