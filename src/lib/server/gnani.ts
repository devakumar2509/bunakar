import "server-only";

/**
 * Gnani Vachana speech APIs (https://docs.gnani.ai).
 *
 * STT  POST https://api.vachana.ai/stt/v3                 (multipart, ≤30 s clip)
 * TTS  POST https://api.vachana.ai/api/v1/tts/inference   (JSON → raw audio bytes)
 * Auth header: X-API-Key-ID
 *
 * Vachana covers Hindi, Bengali, English and 7 more Indian languages but not
 * Odia yet, so Bunakar sends Hindi/Bengali/English speech here and uses the
 * browser's recogniser for Odia. Flip GNANI_STT_LANGS to add "or-IN" the day
 * Gnani ships it — no code change needed.
 */
const BASE = process.env.GNANI_BASE_URL || "https://api.vachana.ai";
export const gnaniConfigured = () => Boolean(process.env.GNANI_API_KEY);

export const GNANI_STT_LANGS = (process.env.GNANI_STT_LANGS ||
  "hi-IN,bn-IN,en-IN,indic-auto,gu-IN,kn-IN,ml-IN,mr-IN,pa-IN,ta-IN,te-IN")
  .split(",")
  .map((s) => s.trim());

export class GnaniError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

export async function gnaniTranscribe(wav: Blob, languageCode: string): Promise<{ transcript: string; detected?: string | null; latencyMs: number; requestId?: string | null }> {
  if (!process.env.GNANI_API_KEY) throw new GnaniError("GNANI_API_KEY not set", 500);
  const form = new FormData();
  form.append("audio_file", wav, "clip.wav"); // Gnani picks the decoder from the extension
  form.append("language_code", languageCode);
  form.append("model", process.env.GNANI_STT_MODEL || "prisma-v3.0");
  form.append("format", "transcribe");

  const t0 = Date.now();
  const res = await fetch(`${BASE}/stt/v3`, {
    method: "POST",
    headers: { "X-API-Key-ID": process.env.GNANI_API_KEY },
    body: form,
    signal: AbortSignal.timeout(30_000),
  });
  const body = (await res.json().catch(() => ({}))) as {
    success?: boolean;
    transcript?: string;
    detected_language_code?: string;
    request_id?: string;
    error?: { message?: string } | string;
    message?: string;
  };
  if (!res.ok || body.success === false) {
    const msg = typeof body.error === "string" ? body.error : body.error?.message || body.message || `Gnani STT failed (${res.status})`;
    throw new GnaniError(msg, res.status);
  }
  return {
    transcript: (body.transcript || "").trim(),
    detected: body.detected_language_code ?? null,
    latencyMs: Date.now() - t0,
    requestId: body.request_id ?? null,
  };
}

export async function gnaniSpeak(text: string, language = "hi-IN"): Promise<{ audio: ArrayBuffer; contentType: string }> {
  if (!process.env.GNANI_API_KEY) throw new GnaniError("GNANI_API_KEY not set", 500);
  const model = process.env.GNANI_TTS_MODEL || "timbre-v3.0";
  const voice = process.env.GNANI_TTS_VOICE || "";

  const call = async (withVoice: boolean) =>
    fetch(`${BASE}/api/v1/tts/inference`, {
      method: "POST",
      headers: { "X-API-Key-ID": process.env.GNANI_API_KEY!, "Content-Type": "application/json" },
      body: JSON.stringify({
        text: text.slice(0, 2000),
        model,
        language,
        ...(withVoice && voice ? { voice } : {}),
        audio_config: { sample_rate: 24000, container: "mp3" },
      }),
      signal: AbortSignal.timeout(30_000),
    });

  let res = await call(true);
  // A voice name from the other model's catalogue returns 400 — retry with the default voice.
  if (res.status === 400 && voice) res = await call(false);
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { message?: string };
    throw new GnaniError(body.message || `Gnani TTS failed (${res.status})`, res.status);
  }
  return { audio: await res.arrayBuffer(), contentType: res.headers.get("content-type") || "audio/mpeg" };
}
