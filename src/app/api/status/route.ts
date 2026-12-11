import { gnaniConfigured, GNANI_STT_LANGS } from "@/lib/server/gnani";
import { USD_INR, budgetLeft } from "@/lib/server/ledger";
import { MODEL_TEXT, MODEL_VISION, PRUNE_BASE_URL, pruneConfigured } from "@/lib/server/prune";

export const dynamic = "force-dynamic";

export async function GET() {
  const budget = await budgetLeft();
  return Response.json({
    prune: { configured: pruneConfigured(), baseUrl: PRUNE_BASE_URL, visionModel: MODEL_VISION, textModel: MODEL_TEXT },
    gnani: { configured: gnaniConfigured(), sttLanguages: GNANI_STT_LANGS },
    budget,
    usdInr: USD_INR,
  });
}
