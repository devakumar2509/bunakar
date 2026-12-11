import { z } from "zod";
import { weaverIdFrom } from "@/lib/server/ids";
import { newSlug, saveImage, saveListing } from "@/lib/server/listings";
import { rateLimit, tooMany } from "@/lib/server/ratelimit";
import { MATERIALS, PRODUCT_TYPES } from "@/lib/i18n";
import type { Listing } from "@/lib/types";
import { isValidVpa } from "@/lib/upi";
import { WEAVES } from "@/lib/weaves";

const MAX_IMAGE = 3_000_000;

const bi = (max: number) => z.object({ en: z.string().trim().min(1).max(max), hi: z.string().trim().max(max).default("") });

const Data = z.object({
  weaver: z.object({
    name: z.string().trim().min(1, "Please add the weaver's name").max(60),
    village: z.string().trim().max(60).nullish(),
    district: z.string().trim().max(60).nullish(),
    upiId: z.string().trim().refine(isValidVpa, "Please enter a valid UPI ID, e.g. name@okaxis"),
  }),
  product: z.object({
    type: z.enum(PRODUCT_TYPES as [string, ...string[]]),
    weave: z.enum(WEAVES.map((w) => w.id) as [string, ...string[]]),
    material: z.enum(MATERIALS as [string, ...string[]]),
    colors: z.array(z.string().max(40)).max(6).default([]),
    motifs: z.array(z.string().max(40)).max(6).default([]),
    lengthM: z.number().positive().max(20).nullish(),
    labourDays: z.number().int().positive().max(365).nullish(),
  }),
  title: bi(120),
  description: bi(1200),
  story: bi(2400),
  highlights: z.object({ en: z.array(z.string().max(160)).max(5), hi: z.array(z.string().max(160)).max(5) }),
  care: bi(400),
  tags: z.array(z.string().max(40)).max(10).default([]),
  price: z.number().int().min(50).max(1_000_000),
  priceRange: z.object({ min: z.number(), max: z.number() }),
  transcript: z.string().max(1500).nullish(),
  aiCostUsd: z.number().min(0).max(10).default(0),
  aiCalls: z.number().int().min(0).max(50).default(0),
});

function imageExt(buf: Uint8Array): "jpg" | "png" | "webp" | null {
  if (buf[0] === 0xff && buf[1] === 0xd8) return "jpg";
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "png";
  if (buf[0] === 0x52 && buf[1] === 0x49 && buf[8] === 0x57 && buf[9] === 0x45) return "webp";
  return null;
}

async function readImageField(v: FormDataEntryValue | null): Promise<{ buf: Buffer; ext: string } | null> {
  if (!(v instanceof Blob) || v.size === 0 || v.size > MAX_IMAGE) return null;
  const buf = Buffer.from(await v.arrayBuffer());
  const ext = imageExt(buf);
  return ext ? { buf, ext } : null;
}

export async function POST(req: Request) {
  const rl = rateLimit(req, "publish", 20);
  if (!rl.ok) return tooMany(rl.retryAfter);

  const form = await req.formData().catch(() => null);
  if (!form) return Response.json({ error: "Invalid form" }, { status: 400 });

  let json: unknown;
  try {
    json = JSON.parse(String(form.get("data") || ""));
  } catch {
    return Response.json({ error: "Invalid listing data" }, { status: 400 });
  }
  const parsed = Data.safeParse(json);
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message || "Invalid listing" }, { status: 400 });
  const d = parsed.data;

  const image = await readImageField(form.get("image"));
  if (!image) return Response.json({ error: "Missing or invalid product image" }, { status: 400 });
  const original = await readImageField(form.get("original"));

  const slug = newSlug(d.product.weave.split("_")[0]);
  const imageName = `${slug}.${image.ext}`;
  await saveImage(imageName, image.buf);
  let originalName: string | null = null;
  if (original) {
    originalName = `${slug}-orig.${original.ext}`;
    await saveImage(originalName, original.buf);
  }

  const listing: Listing = {
    slug,
    createdAt: new Date().toISOString(),
    weaver: {
      id: weaverIdFrom(d.weaver.upiId, d.weaver.name),
      name: d.weaver.name,
      village: d.weaver.village ?? null,
      district: d.weaver.district ?? null,
      upiId: d.weaver.upiId,
    },
    product: {
      type: d.product.type as Listing["product"]["type"],
      weave: d.product.weave as Listing["product"]["weave"],
      material: d.product.material as Listing["product"]["material"],
      colors: d.product.colors,
      motifs: d.product.motifs,
      lengthM: d.product.lengthM ?? null,
      labourDays: d.product.labourDays ?? null,
    },
    title: d.title,
    description: d.description,
    story: d.story,
    highlights: d.highlights,
    care: d.care,
    tags: d.tags,
    price: d.price,
    priceRange: d.priceRange,
    image: imageName,
    originalImage: originalName,
    transcript: d.transcript ?? null,
    aiCostUsd: d.aiCostUsd,
    aiCalls: d.aiCalls,
  };
  await saveListing(listing);
  return Response.json({ slug, url: `/s/${slug}` }, { status: 201 });
}
