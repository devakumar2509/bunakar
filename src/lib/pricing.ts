/**
 * Fair-price engine.
 *
 * Pricing is deliberately rule-based, not an LLM guess: it costs nothing to
 * run, is explainable to the weaver, and the AI only contributes what it is
 * good at — reading the craft complexity from the photo.
 *
 * Numbers are indicative ranges for a hackathon demo, built from
 * (material + labour at a fair daily wage) x craft premium. Tune them with a
 * weaver cooperative before real use.
 */
import type { Complexity, Material, PriceBreakdown, ProductType } from "./types";
import type { WeaveId } from "./weaves";

/** Fair daily wage for a skilled handloom weaver (INR). Configurable. */
export const FAIR_DAILY_WAGE = Number(process.env.FAIR_DAILY_WAGE_INR || 550);

const MATERIAL_COST: Record<ProductType, Record<Material, number>> = {
  saree: { cotton: 900, cotton_silk: 1800, silk: 4500, tussar: 3500, other: 1000 },
  dupatta: { cotton: 300, cotton_silk: 600, silk: 1500, tussar: 1200, other: 350 },
  stole: { cotton: 200, cotton_silk: 400, silk: 1000, tussar: 800, other: 250 },
  fabric: { cotton: 250, cotton_silk: 500, silk: 1300, tussar: 1000, other: 300 }, // per metre
  dress_material: { cotton: 700, cotton_silk: 1300, silk: 3200, tussar: 2600, other: 800 },
  other: { cotton: 400, cotton_silk: 800, silk: 2000, tussar: 1500, other: 500 },
};

/** Typical loom days when the weaver doesn't say. */
const DEFAULT_DAYS: Record<ProductType, Record<Complexity, number>> = {
  saree: { simple: 5, medium: 9, intricate: 16 },
  dupatta: { simple: 2, medium: 4, intricate: 7 },
  stole: { simple: 1, medium: 2, intricate: 4 },
  fabric: { simple: 1, medium: 1, intricate: 2 },
  dress_material: { simple: 3, medium: 5, intricate: 8 },
  other: { simple: 2, medium: 4, intricate: 7 },
};

/** Tie-dye ikat and extra-weft work demand more skill than plain weaving. */
const WEAVE_PREMIUM: Record<WeaveId, number> = {
  sambalpuri_bandha: 1.35,
  pasapalli: 1.3,
  bomkai: 1.3,
  kotpad: 1.4, // natural dyes
  berhampuri_patta: 1.35,
  habaspuri: 1.25,
  khandua: 1.4,
  other: 1.1,
};

const COMPLEXITY_PREMIUM: Record<Complexity, number> = { simple: 1.0, medium: 1.1, intricate: 1.3 };

const roundTo = (n: number, step: number) => Math.max(step, Math.round(n / step) * step);

export function priceFor(input: {
  productType: ProductType;
  material: Material;
  weave: WeaveId;
  complexity: Complexity;
  labourDays: number | null;
  askingPrice?: number | null;
}): PriceBreakdown {
  const { productType, material, weave, complexity } = input;
  const days =
    input.labourDays && input.labourDays > 0 && input.labourDays < 120
      ? input.labourDays
      : DEFAULT_DAYS[productType][complexity];

  const materialCost = MATERIAL_COST[productType][material];
  const labourCost = days * FAIR_DAILY_WAGE;
  const base = materialCost + labourCost;
  const premium = WEAVE_PREMIUM[weave] * COMPLEXITY_PREMIUM[complexity];
  const fair = base * premium;
  const craftPremium = fair - base;

  const step = fair > 5000 ? 100 : 50;
  const min = roundTo(base * 1.1, step); // never below cost + 10%
  const max = roundTo(fair * 1.25, step);
  let suggested = roundTo(fair, step);

  const basis = [
    `Material (${material.replace("_", "-")} ${productType.replace("_", " ")}): ₹${materialCost.toLocaleString("en-IN")}`,
    `Labour: ${days} day${days === 1 ? "" : "s"} × ₹${FAIR_DAILY_WAGE} fair wage = ₹${labourCost.toLocaleString("en-IN")}`,
    `Craft premium (${weave.replace(/_/g, " ")}, ${complexity}): ×${premium.toFixed(2)}`,
  ];

  // Respect the weaver's own asking price when it's within a sane band.
  if (input.askingPrice && input.askingPrice >= min * 0.8 && input.askingPrice <= max * 1.5) {
    suggested = roundTo(input.askingPrice, step);
    basis.push(`Weaver's asking price ₹${input.askingPrice.toLocaleString("en-IN")} kept as suggested price`);
  } else if (input.askingPrice) {
    basis.push(`Weaver asked ₹${input.askingPrice.toLocaleString("en-IN")} — outside the fair band, shown for reference`);
  }

  return {
    min,
    max: Math.max(max, suggested),
    suggested,
    materialCost,
    labourCost,
    craftPremium: Math.round(craftPremium),
    labourDays: days,
    dailyWage: FAIR_DAILY_WAGE,
    basis,
  };
}
