import type { WeaveId } from "./weaves";

export type ProductType = "saree" | "dupatta" | "stole" | "fabric" | "dress_material" | "other";
export type Material = "cotton" | "silk" | "tussar" | "cotton_silk" | "other";
export type Complexity = "simple" | "medium" | "intricate";
export type Lang = "en" | "hi";
export type Bi = { en: string; hi: string };

/** What the vision call sees + what it extracted from the weaver's words. */
export type Analysis = {
  product_type: ProductType;
  weave: WeaveId;
  weave_confidence: number;
  material: Material;
  colors: string[];
  motifs: string[];
  complexity: Complexity;
  weaver_name: string | null;
  village: string | null;
  district: string | null;
  labour_days: number | null;
  asking_price: number | null;
  length_m: number | null;
  photo_issues: string[];
};

export type Copy = {
  title: Bi;
  description: Bi;
  highlights: { en: string[]; hi: string[] };
  care: Bi;
  tags: string[];
  /** Read back to the weaver so they can confirm the listing. */
  weaver_summary_or: string;
  weaver_summary_hi: string;
};

export type Story = { story: Bi };

export type PriceBreakdown = {
  min: number;
  max: number;
  suggested: number;
  materialCost: number;
  labourCost: number;
  craftPremium: number;
  labourDays: number;
  dailyWage: number;
  basis: string[];
};

export type AiCallMeta = {
  feature: string;
  model: string;
  routedModel?: string | null;
  promptTokens: number;
  completionTokens: number;
  costUsd: number;
  costSource: "prune" | "estimate" | "demo" | "none";
  costSavedUsd?: number | null;
  cacheHit?: boolean;
  latencyMs: number;
  via: "prune" | "demo" | "gnani" | "browser";
  receipt?: string | null;
  optimizations?: string[];
};

export type GenerateResult = {
  analysis: Analysis;
  copy: Copy;
  story: Story;
  price: PriceBreakdown;
  calls: AiCallMeta[];
  mode: "live" | "demo" | "degraded";
  notice?: string;
};

export type Listing = {
  slug: string;
  createdAt: string;
  weaver: { id: string; name: string; village: string | null; district: string | null; upiId: string; phone?: string | null };
  product: { type: ProductType; weave: WeaveId; material: Material; colors: string[]; motifs: string[]; lengthM: number | null; labourDays: number | null };
  title: Bi;
  description: Bi;
  story: Bi;
  highlights: { en: string[]; hi: string[] };
  care: Bi;
  tags: string[];
  price: number;
  priceRange: { min: number; max: number };
  image: string; // file name under data/images
  originalImage: string | null;
  transcript: string | null;
  aiCostUsd: number;
  aiCalls: number;
};
