import { GNANI_STT_LANGS, GnaniError, gnaniConfigured, gnaniTranscribe } from "@/lib/server/gnani";
import { USD_INR, record } from "@/lib/server/ledger";
import { rateLimit, tooMany } from "@/lib/server/ratelimit";

export const maxDuration = 40;

const MAX_BYTES = 1_100_000; // 30 s of 16 kHz mono 16-bit WAV ≈ 960 KB
const INR_PER_AUDIO_HOUR = Number(process.env.GNANI_STT_INR_PER_HOUR || 20);

function wavSeconds(buf: ArrayBuffer): number {
  const v = new DataView(buf);
  if (buf.byteLength < 44 || v.getUint32(0, false) !== 0x52494646) return 0; // "RIFF"
  const byteRate = v.getUint32(28, true);
  return byteRate ? (buf.byteLength - 44) / byteRate : 0;
}

export async function POST(req: Request) {
  const rl = rateLimit(req, "stt", 20);
  if (!rl.ok) return tooMany(rl.retryAfter);

  const form = await req.formData().catch(() => null);
  const audio = form?.get("audio");
  const lang = String(form?.get("lang") || "hi-IN");
  if (!(audio instanceof Blob)) return Response.json({ error: "No audio" }, { status: 400 });
  if (audio.size > MAX_BYTES) return Response.json({ error: "Recording is too long (max 30 seconds)" }, { status: 413 });

  if (!gnaniConfigured()) {
    return Response.json({ error: "Gnani is not configured", fallback: "browser" }, { status: 501 });
  }
  if (!GNANI_STT_LANGS.includes(lang)) {
    return Response.json({ error: `Gnani does not support ${lang} yet`, fallback: "browser" }, { status: 422 });
  }

  const buf = await audio.arrayBuffer();
  const seconds = wavSeconds(buf);
  try {
    const r = await gnaniTranscribe(new Blob([buf], { type: "audio/wav" }), lang);
    await record([
      {
        feature: "speech_to_text",
        model: process.env.GNANI_STT_MODEL || "prisma-v3.0",
        promptTokens: 0,
        completionTokens: 0,
        costUsd: (seconds / 3600) * (INR_PER_AUDIO_HOUR / USD_INR),
        costSource: "estimate",
        latencyMs: r.latencyMs,
        via: "gnani",
        status: "ok",
      },
    ]);
    return Response.json({ transcript: r.transcript, detected: r.detected, seconds, engine: "gnani" });
  } catch (e) {
    const status = e instanceof GnaniError ? e.status : 500;
    console.error("[transcribe]", e);
    return Response.json({ error: e instanceof Error ? e.message : "Transcription failed", fallback: "browser" }, { status: status >= 400 && status < 600 ? status : 502 });
  }
}
