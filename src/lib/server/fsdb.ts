import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";

/**
 * Tiny file-backed storage. Good enough for a hackathon demo running on one
 * Node process (local machine, a VM, Railway/Render with a disk). For
 * serverless hosting swap this module for a KV/Blob store.
 */
// turbopackIgnore: runtime data folder, not something to trace into the server bundle.
export const DATA_DIR = path.resolve(/*turbopackIgnore: true*/ process.env.DATA_DIR || path.join(process.cwd(), "data"));
export const IMAGES_DIR = path.join(DATA_DIR, "images");
export const LISTINGS_DIR = path.join(DATA_DIR, "listings");

let ready: Promise<void> | null = null;
export function ensureDirs(): Promise<void> {
  ready ??= (async () => {
    await fs.mkdir(IMAGES_DIR, { recursive: true });
    await fs.mkdir(LISTINGS_DIR, { recursive: true });
  })();
  return ready;
}

const locks = new Map<string, Promise<unknown>>();
/** Serialise read-modify-write cycles per file so concurrent requests don't clobber each other. */
export async function withLock<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const prev = locks.get(key) ?? Promise.resolve();
  const next = prev.then(fn, fn);
  locks.set(key, next.catch(() => undefined));
  return next;
}

export async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await fs.readFile(file, "utf8")) as T;
  } catch {
    return fallback;
  }
}

export async function writeJsonAtomic(file: string, data: unknown): Promise<void> {
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2));
  await fs.rename(tmp, file);
}

/** Only allow simple file names — blocks path traversal through route params. */
export function safeName(name: string): string | null {
  return /^[a-z0-9][a-z0-9._-]{0,80}$/i.test(name) && !name.includes("..") ? name : null;
}
