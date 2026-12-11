import "server-only";

/** Fixed-window in-memory limiter — enough to stop a runaway client loop in a demo. */
const hits = new Map<string, { count: number; reset: number }>();

export function rateLimit(req: Request, bucket: string, limit: number, windowMs = 60_000): { ok: boolean; retryAfter: number } {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const cur = hits.get(key);
  if (!cur || cur.reset < now) {
    hits.set(key, { count: 1, reset: now + windowMs });
    return { ok: true, retryAfter: 0 };
  }
  cur.count += 1;
  return { ok: cur.count <= limit, retryAfter: Math.ceil((cur.reset - now) / 1000) };
}

export function tooMany(retryAfter: number) {
  return Response.json({ error: "Too many requests. Please wait a minute." }, { status: 429, headers: { "Retry-After": String(retryAfter) } });
}
