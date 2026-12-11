import { z } from "zod";
import { generateListing } from "@/lib/server/generate";
import { weaverIdFrom } from "@/lib/server/ids";
import { rateLimit, tooMany } from "@/lib/server/ratelimit";
import { MATERIALS, PRODUCT_TYPES } from "@/lib/i18n";
import { WEAVES } from "@/lib/weaves";

export const maxDuration = 60;

const MAX_IMAGE_CHARS = 2_500_000; // ~1.8 MB JPEG as base64

const Body = z.object({
  image: z
    .string()
    .max(MAX_IMAGE_CHARS, "Photo is too large")
    .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/, "Photo must be a JPEG/PNG/WebP data URL"),
  transcript: z.string().max(1500).default(""),
  speechLang: z.string().max(20).default("or-IN"),
  hints: z
    .object({
      productType: z.enum(PRODUCT_TYPES as [string, ...string[]]).nullish(),
      material: z.enum(MATERIALS as [string, ...string[]]).nullish(),
      weave: z.enum(WEAVES.map((w) => w.id) as [string, ...string[]]).nullish(),
      weaverName: z.string().max(60).nullish(),
      village: z.string().max(60).nullish(),
      labourDays: z.number().int().min(1).max(365).nullish(),
      askingPrice: z.number().int().min(50).max(1_000_000).nullish(),
    })
    .default({}),
  upiId: z.string().max(120).nullish(),
});

export async function POST(req: Request) {
  const rl = rateLimit(req, "generate", Number(process.env.RATE_LIMIT_GENERATE_PER_MIN || 12));
  if (!rl.ok) return tooMany(rl.retryAfter);

  let parsed;
  try {
    parsed = Body.safeParse(await req.json());
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message || "Invalid request" }, { status: 400 });
  }
  const b = parsed.data;
  const ip = req.headers.get("x-forwarded-for") || "local";

  try {
    const result = await generateListing({
      imageDataUrl: b.image,
      transcript: b.transcript.trim(),
      speechLang: b.speechLang,
      hints: { ...(b.hints as Record<string, unknown>), transcript: b.transcript } as Parameters<typeof generateListing>[0]["hints"],
      weaverId: weaverIdFrom(b.upiId || b.hints.weaverName, ip),
    });
    return Response.json(result);
  } catch (e) {
    console.error("[generate]", e);
    return Response.json({ error: "Could not create the listing. Please try again." }, { status: 500 });
  }
}
