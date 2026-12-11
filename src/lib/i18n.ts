import type { Material, ProductType } from "./types";

export const PRODUCT_NAMES: Record<ProductType, { en: string; hi: string; or: string }> = {
  saree: { en: "Saree", hi: "साड़ी", or: "ଶାଢ଼ୀ" },
  dupatta: { en: "Dupatta", hi: "दुपट्टा", or: "ଓଢ଼ଣୀ" },
  stole: { en: "Stole", hi: "स्टोल", or: "ଷ୍ଟୋଲ" },
  fabric: { en: "Fabric", hi: "कपड़ा", or: "କପଡ଼ା" },
  dress_material: { en: "Dress Material", hi: "ड्रेस मटीरियल", or: "ଡ୍ରେସ ମେଟେରିଆଲ" },
  other: { en: "Handloom Piece", hi: "हथकरघा उत्पाद", or: "ହସ୍ତତନ୍ତ ସାମଗ୍ରୀ" },
};

export const MATERIAL_NAMES: Record<Material, { en: string; hi: string; or: string }> = {
  cotton: { en: "Cotton", hi: "सूती", or: "କପା" },
  silk: { en: "Silk", hi: "रेशम", or: "ପାଟ" },
  tussar: { en: "Tussar Silk", hi: "तसर रेशम", or: "ତସର" },
  cotton_silk: { en: "Cotton-Silk", hi: "सूती-रेशम", or: "କପା-ପାଟ" },
  other: { en: "Handloom", hi: "हथकरघा", or: "ହସ୍ତତନ୍ତ" },
};

export const PRODUCT_TYPES = Object.keys(PRODUCT_NAMES) as ProductType[];
export const MATERIALS = Object.keys(MATERIAL_NAMES) as Material[];

/** Odia digits → ASCII so "୧୦ ଦିନ" parses as 10 days. */
export function normaliseDigits(s: string): string {
  return s
    .replace(/[୦-୯]/g, (d) => String(d.charCodeAt(0) - 0x0b66))
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966))
    .replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6));
}

export const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
