import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { IMAGES_DIR, LISTINGS_DIR, ensureDirs, readJson, safeName, writeJsonAtomic } from "./fsdb";
import type { Listing } from "../types";

const SLUG_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

export function newSlug(prefix: string): string {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  const id = [...bytes].map((b) => SLUG_ALPHABET[b % SLUG_ALPHABET.length]).join("");
  const p = prefix.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 24) || "weave";
  return `${p}-${id}`;
}

export async function saveImage(name: string, data: Buffer): Promise<void> {
  await ensureDirs();
  const safe = safeName(name);
  if (!safe) throw new Error("bad image name");
  await fs.writeFile(path.join(IMAGES_DIR, safe), data);
}

export async function readImage(name: string): Promise<Buffer | null> {
  const safe = safeName(name);
  if (!safe) return null;
  try {
    return await fs.readFile(path.join(IMAGES_DIR, safe));
  } catch {
    return null;
  }
}

export async function saveListing(listing: Listing): Promise<void> {
  await ensureDirs();
  await writeJsonAtomic(path.join(LISTINGS_DIR, `${listing.slug}.json`), listing);
}

export async function getListing(slug: string): Promise<Listing | null> {
  const safe = safeName(slug);
  if (!safe) return null;
  await ensureDirs();
  return readJson<Listing | null>(path.join(LISTINGS_DIR, `${safe}.json`), null);
}

export async function listListings(limit = 50): Promise<Listing[]> {
  await ensureDirs();
  const files = (await fs.readdir(LISTINGS_DIR)).filter((f) => f.endsWith(".json"));
  const items = await Promise.all(files.map((f) => readJson<Listing | null>(path.join(LISTINGS_DIR, f), null)));
  return items
    .filter((x): x is Listing => !!x)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit);
}

export async function countListings(): Promise<number> {
  await ensureDirs();
  return (await fs.readdir(LISTINGS_DIR)).filter((f) => f.endsWith(".json")).length;
}
