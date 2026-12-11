import "server-only";
import OpenAI, { APIError } from "openai";
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";
import type { AiCallMeta } from "../types";

/**
 * Every LLM call in Bunakar goes through Prune (https://withprune.com):
 *  - provider keys live in Prune's vault, this app only holds a prune_… key
 *  - Shield blocks prompt injection (we opt in with X-Prune-Injection: block)
 *  - spend caps + per-weaver attribution (X-Prune-Customer-Id)
 *  - per-feature cost view (X-Prune-Feature-Id) and caching (X-Prune-Cache)
 */
export const PRUNE_BASE_URL = process.env.PRUNE_BASE_URL || "https://api.withprune.com/v1";
export const MODEL_VISION = process.env.PRUNE_MODEL_VISION || "gpt-4o-mini";
export const MODEL_TEXT = process.env.PRUNE_MODEL_TEXT || "gpt-4o-mini";
const JSON_MODE = process.env.PRUNE_JSON_MODE !== "0";

export const pruneConfigured = () => Boolean(process.env.PRUNE_API_KEY);

let client: OpenAI | null = null;
function getClient(): OpenAI {
  if (!process.env.PRUNE_API_KEY) throw new Error("PRUNE_API_KEY is not set");
  client ??= new OpenAI({
    apiKey: process.env.PRUNE_API_KEY,
    baseURL: PRUNE_BASE_URL,
    // Never let the SDK silently retry a spend-cap 429 — we handle it.
    maxRetries: 0,
    timeout: 45_000,
    defaultHeaders: {
      "X-Prune-Workload": "bunakar-storefront",
      "X-Prune-Injection": process.env.PRUNE_INJECTION_MODE || "block",
    },
  });
  return client;
}

/** USD per 1M tokens — only used when Prune doesn't report the cost itself. */
const PRICES: Record<string, [number, number]> = {
  "gpt-4o-mini": [0.15, 0.6],
  "gpt-4o": [2.5, 10],
  "gpt-4.1-mini": [0.4, 1.6],
  "gpt-4.1-nano": [0.1, 0.4],
  "gpt-5-mini": [0.25, 2],
  "gpt-5-nano": [0.05, 0.4],
  "gemini-2.5-flash": [0.3, 2.5],
  "gemini-2.5-flash-lite": [0.1, 0.4],
  "claude-haiku-4-5": [1, 5],
};
export function estimateUsd(model: string, inTok: number, outTok: number): number {
  const key = Object.keys(PRICES)
    .sort((a, b) => b.length - a.length)
    .find((k) => model.toLowerCase().includes(k));
  const [i, o] = key ? PRICES[key] : [0.5, 1.5];
  return (inTok * i + outTok * o) / 1_000_000;
}

const BUDGET_CODES = new Set(["spend_cap", "token_budget", "customer_budget", "anomaly_spike", "run_budget", "plan_limit", "free_trial_ended"]);
const SAFETY_CODES = new Set(["prompt_injection", "canary_leak", "tool_policy", "card_readback_blocked"]);

export class PruneBlockedError extends Error {
  constructor(
    public code: string,
    public status: number,
    public kind: "budget" | "safety" | "rate" | "config" | "unavailable" | "provider",
    message: string,
    public docsUrl?: string | null,
  ) {
    super(message);
  }
  /** Short, weaver-friendly explanation shown in the UI. */
  get userMessage(): string {
    switch (this.kind) {
      case "budget":
        return "Today's AI budget is used up, so Bunakar wrote this listing from its offline templates. You can still publish it.";
      case "safety":
        return "Prune's Shield flagged the voice note as unsafe (prompt injection), so it was ignored and the listing was written from the photo alone.";
      case "rate":
        return "Too many requests right now — used offline templates. Try again in a minute for full AI copy.";
      case "config":
        return "The AI gateway isn't configured correctly (key/model), so offline templates were used.";
      default:
        return "The AI service is busy, so offline templates were used. You can still publish.";
    }
  }
}

function toBlocked(err: unknown): PruneBlockedError {
  if (err instanceof APIError) {
    const h = err.headers;
    const body = (err.error ?? {}) as Record<string, unknown>;
    const code = String(h?.get?.("x-prune-shield-code") || body.code || err.code || `http_${err.status ?? "x"}`);
    const docs = (h?.get?.("x-prune-docs-url") as string | null) || (body.docs_url as string | undefined) || null;
    const status = err.status ?? 0;
    const kind: PruneBlockedError["kind"] = BUDGET_CODES.has(code)
      ? "budget"
      : SAFETY_CODES.has(code)
        ? "safety"
        : code === "rate_limit" || code === "loop_detected" || status === 429
          ? "rate"
          : status === 401 || status === 403 || status === 404 || code.endsWith("_blocked")
            ? "config"
            : status >= 500
              ? "unavailable"
              : "provider";
    return new PruneBlockedError(code, status, kind, String(body.error || body.message || err.message), docs);
  }
  const msg = err instanceof Error ? err.message : String(err);
  return new PruneBlockedError("network_error", 0, "unavailable", msg);
}

type PruneMetadata = {
  cache_hit?: boolean;
  routed_model?: string;
  original_model?: string;
  cost_saved?: number;
  cost_with_prune_usd?: number;
  cost?: number;
  optimizations_applied?: string[];
  receipt_signature?: string;
};

export type JsonCall = {
  feature: "product_vision" | "listing_copy" | "weave_story";
  model: string;
  messages: ChatCompletionMessageParam[];
  maxTokens: number;
  temperature?: number;
  customerId?: string | null;
  cache?: "off" | "exact" | "normalized" | "semantic";
};

export type JsonResult<T> = { data: T; meta: AiCallMeta; truncated: boolean };

function extractJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start >= 0 && end > start) return JSON.parse(text.slice(start, end + 1));
    throw new Error("Model did not return JSON");
  }
}

export async function pruneJson<T>(call: JsonCall): Promise<JsonResult<T>> {
  const headers: Record<string, string> = { "X-Prune-Feature-Id": call.feature };
  if (call.customerId) headers["X-Prune-Customer-Id"] = call.customerId;
  if (call.cache) headers["X-Prune-Cache"] = call.cache;

  const t0 = Date.now();
  const attempt = async () =>
    getClient()
      .chat.completions.create(
        {
          model: call.model,
          messages: call.messages,
          max_tokens: call.maxTokens,
          temperature: call.temperature ?? 0.4,
          ...(JSON_MODE ? { response_format: { type: "json_object" as const } } : {}),
        },
        { headers },
      )
      .withResponse();

  let res: Awaited<ReturnType<typeof attempt>>;
  try {
    res = await attempt();
  } catch (err) {
    const blocked = toBlocked(err);
    // Shield fails closed with 503 + Retry-After; one short retry is worth it.
    if (blocked.kind === "unavailable" && err instanceof APIError) {
      const ra = Number(err.headers?.get?.("retry-after") || 1);
      if (ra <= 3) {
        await new Promise((r) => setTimeout(r, ra * 1000));
        try {
          res = await attempt();
        } catch (err2) {
          throw toBlocked(err2);
        }
      } else throw blocked;
    } else throw blocked;
  }

  const { data: completion, response } = res!;
  const meta = ((completion as unknown as { prune_metadata?: PruneMetadata }).prune_metadata ?? {}) as PruneMetadata;
  const h = response.headers;
  const promptTokens = completion.usage?.prompt_tokens ?? 0;
  const completionTokens = completion.usage?.completion_tokens ?? 0;
  const cacheHit = meta.cache_hit ?? h.get("x-prune-cache-hit") === "true";
  const routed = meta.routed_model || h.get("x-prune-routed-model") || completion.model || call.model;

  const reported = typeof meta.cost_with_prune_usd === "number" ? meta.cost_with_prune_usd : typeof meta.cost === "number" ? meta.cost : null;
  const costUsd = reported ?? (cacheHit ? 0 : estimateUsd(routed, promptTokens, completionTokens));
  const savedHeader = Number(h.get("x-prune-cost-saved"));

  const choice = completion.choices[0];
  const text = choice?.message?.content ?? "";
  const truncated = choice?.finish_reason === "length";

  const aiMeta: AiCallMeta = {
    feature: call.feature,
    model: call.model,
    routedModel: routed,
    promptTokens,
    completionTokens,
    costUsd,
    costSource: reported !== null ? "prune" : "estimate",
    costSavedUsd: typeof meta.cost_saved === "number" ? meta.cost_saved : Number.isFinite(savedHeader) ? savedHeader : null,
    cacheHit,
    latencyMs: Date.now() - t0,
    via: "prune",
    receipt: meta.receipt_signature ? meta.receipt_signature.slice(0, 24) : null,
    optimizations: meta.optimizations_applied ?? [],
  };

  let data: T;
  try {
    data = extractJson(text) as T;
  } catch (e) {
    const err = new PruneBlockedError("bad_json", 200, "provider", (e as Error).message);
    (err as PruneBlockedError & { meta?: AiCallMeta }).meta = aiMeta;
    throw err;
  }
  return { data, meta: aiMeta, truncated };
}
