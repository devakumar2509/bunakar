import { GnaniError, gnaniConfigured, gnaniSpeak } from "@/lib/server/gnani";
import { USD_INR, record } from "@/lib/server/ledger";
import { rateLimit, tooMany } from "@/lib/server/ratelimit";

const INR_PER_10K_CHARS = Number(process.env.GNANI_TTS_INR_PER_10K || 18);

export async function POST(req: Request) {
  const rl = rateLimit(req, "tts", 20);
  if (!rl.ok) return tooMany(rl.retryAfter);

  const body = (await req.json().catch(() => ({}))) as { text?: string; lang?: string };
  const text = (body.text || "").trim().slice(0, 600);
  const lang = body.lang || "hi-IN";
  if (!text) return Response.json({ error: "No text" }, { status: 400 });
  if (!gnaniConfigured()) return Response.json({ error: "Gnani is not configured", fallback: "browser" }, { status: 501 });

  const t0 = Date.now();
  try {
    const { audio, contentType } = await gnaniSpeak(text, lang);
    await record([
      {
        feature: "text_to_speech",
        model: process.env.GNANI_TTS_MODEL || "timbre-v3.0",
        promptTokens: 0,
        completionTokens: 0,
        costUsd: (text.length / 10_000) * (INR_PER_10K_CHARS / USD_INR),
        costSource: "estimate",
        latencyMs: Date.now() - t0,
        via: "gnani",
        status: "ok",
      },
    ]);
    return new Response(audio, { headers: { "Content-Type": contentType, "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[tts]", e);
    const status = e instanceof GnaniError && e.status >= 400 ? e.status : 502;
    return Response.json({ error: e instanceof Error ? e.message : "TTS failed", fallback: "browser" }, { status });
  }
}
