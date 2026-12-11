import "server-only";
import { createHash } from "node:crypto";

/**
 * Stable, non-reversible weaver id used for Prune's X-Prune-Customer-Id
 * (per-weaver cost attribution / customer budgets). We never send the UPI id
 * or name itself to the AI gateway.
 */
export function weaverIdFrom(upiOrName: string | null | undefined, fallback: string): string {
  const basis = (upiOrName || fallback || "anon").trim().toLowerCase();
  return "w_" + createHash("sha256").update(`bunakar:${basis}`).digest("hex").slice(0, 12);
}
