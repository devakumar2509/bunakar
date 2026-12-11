import "server-only";
import path from "node:path";
import { DATA_DIR, ensureDirs, readJson, withLock, writeJsonAtomic } from "./fsdb";
import type { AiCallMeta } from "../types";

export type LedgerEntry = AiCallMeta & {
  id: string;
  at: string;
  status: "ok" | "blocked" | "error" | "demo";
  weaverId?: string | null;
  shieldCode?: string | null;
  error?: string | null;
};

const FILE = path.join(DATA_DIR, "ledger.json");
const MAX_ENTRIES = 5000;

/** App-side daily budget (USD). Defence in depth on top of Prune's own spend cap. */
export const APP_DAILY_BUDGET_USD = Number(process.env.APP_DAILY_BUDGET_USD || 2);
export const USD_INR = Number(process.env.USD_INR || 88);

export async function record(entries: Omit<LedgerEntry, "id" | "at">[]): Promise<void> {
  if (!entries.length) return;
  await ensureDirs();
  await withLock(FILE, async () => {
    const all = await readJson<LedgerEntry[]>(FILE, []);
    const at = new Date().toISOString();
    for (const e of entries) all.push({ ...e, id: crypto.randomUUID(), at });
    await writeJsonAtomic(FILE, all.slice(-MAX_ENTRIES));
  });
}

export async function allEntries(): Promise<LedgerEntry[]> {
  await ensureDirs();
  return readJson<LedgerEntry[]>(FILE, []);
}

function isToday(iso: string) {
  return iso.slice(0, 10) === new Date().toISOString().slice(0, 10); // UTC day, same as Prune's cap reset
}

export async function spentTodayUsd(): Promise<number> {
  const all = await allEntries();
  return all.filter((e) => isToday(e.at) && e.via === "prune").reduce((s, e) => s + (e.costUsd || 0), 0);
}

export async function budgetLeft(): Promise<{ spent: number; budget: number; ok: boolean }> {
  const spent = await spentTodayUsd();
  return { spent, budget: APP_DAILY_BUDGET_USD, ok: spent < APP_DAILY_BUDGET_USD };
}

export type SpendSummary = {
  totalUsd: number;
  todayUsd: number;
  budgetUsd: number;
  calls: number;
  liveCalls: number;
  cacheHits: number;
  blocked: number;
  savedUsd: number;
  listings: number;
  byFeature: { feature: string; calls: number; usd: number; tokens: number }[];
  byWeaver: { weaverId: string; calls: number; usd: number }[];
  byModel: { model: string; calls: number; usd: number }[];
  shieldCodes: { code: string; count: number }[];
  recent: LedgerEntry[];
};

export async function summary(listingCount: number): Promise<SpendSummary> {
  const all = await allEntries();
  const sumBy = <K extends string>(key: (e: LedgerEntry) => K | null | undefined) => {
    const m = new Map<K, { calls: number; usd: number; tokens: number }>();
    for (const e of all) {
      const k = key(e);
      if (!k) continue;
      const cur = m.get(k) ?? { calls: 0, usd: 0, tokens: 0 };
      cur.calls += 1;
      cur.usd += e.costUsd || 0;
      cur.tokens += (e.promptTokens || 0) + (e.completionTokens || 0);
      m.set(k, cur);
    }
    return [...m.entries()].sort((a, b) => b[1].usd - a[1].usd || b[1].calls - a[1].calls);
  };
  const codes = new Map<string, number>();
  for (const e of all) if (e.shieldCode) codes.set(e.shieldCode, (codes.get(e.shieldCode) ?? 0) + 1);

  return {
    totalUsd: all.reduce((s, e) => s + (e.costUsd || 0), 0),
    todayUsd: all.filter((e) => isToday(e.at)).reduce((s, e) => s + (e.costUsd || 0), 0),
    budgetUsd: APP_DAILY_BUDGET_USD,
    calls: all.length,
    liveCalls: all.filter((e) => e.via === "prune" && e.status === "ok").length,
    cacheHits: all.filter((e) => e.cacheHit).length,
    blocked: all.filter((e) => e.status === "blocked").length,
    savedUsd: all.reduce((s, e) => s + (e.costSavedUsd || 0), 0),
    listings: listingCount,
    byFeature: sumBy((e) => e.feature).map(([feature, v]) => ({ feature, ...v })),
    byWeaver: sumBy((e) => e.weaverId ?? null).map(([weaverId, v]) => ({ weaverId, calls: v.calls, usd: v.usd })),
    byModel: sumBy((e) => (e.via === "prune" ? e.routedModel || e.model : null)).map(([model, v]) => ({ model, calls: v.calls, usd: v.usd })),
    shieldCodes: [...codes.entries()].map(([code, count]) => ({ code, count })),
    recent: all.slice(-40).reverse(),
  };
}
