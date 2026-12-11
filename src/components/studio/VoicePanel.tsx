"use client";

import { useEffect, useRef, useState } from "react";
import { MAX_SECONDS, startRecording, type Recording } from "@/lib/client/audio";
import { browserSpeechAvailable, listen, type Listening } from "@/lib/client/speech";
import { SPEECH_LANGS, type Sample } from "@/lib/samples";
import { Icon } from "../Motifs";
import { Button, Chip, inputCls } from "../ui";
import type { AppStatus } from "./Studio";

type Phase = "idle" | "recording" | "transcribing";

export function VoicePanel({
  status,
  lang,
  onLang,
  transcript,
  onTranscript,
  sample,
}: {
  status: AppStatus | null;
  lang: string;
  onLang: (l: string) => void;
  transcript: string;
  onTranscript: (t: string) => void;
  sample: Sample;
}) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [level, setLevel] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [gnaniFailed, setGnaniFailed] = useState(false);
  const recRef = useRef<Recording | null>(null);
  const listenRef = useRef<Listening | null>(null);
  const baseRef = useRef("");
  // The studio renders client-only (see StudioLoader), so this can read `window` directly.
  const [browserOk] = useState(browserSpeechAvailable);

  const gnaniLang = Boolean(status?.gnani.configured && status.gnani.sttLanguages.includes(lang) && !gnaniFailed);
  const engine: "gnani" | "browser" | "none" = gnaniLang ? "gnani" : browserOk ? "browser" : "none";

  // Mic level + timer while recording with Gnani.
  useEffect(() => {
    if (phase !== "recording") return;
    const t0 = Date.now();
    let raf = 0;
    const tick = () => {
      setSeconds((Date.now() - t0) / 1000);
      if (recRef.current) setLevel(recRef.current.level());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  const append = (text: string) => {
    const t = text.trim();
    if (!t) return;
    onTranscript(baseRef.current ? `${baseRef.current} ${t}` : t);
  };

  const stopGnani = async () => {
    const rec = recRef.current;
    recRef.current = null;
    if (!rec) return;
    setPhase("transcribing");
    try {
      const wav = await rec.stop();
      const form = new FormData();
      form.append("audio", wav, "clip.wav");
      form.append("lang", lang);
      const res = await fetch("/api/transcribe", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) {
        if (data.fallback === "browser") setGnaniFailed(true);
        throw new Error(data.error || "Transcription failed");
      }
      if (!data.transcript) setError("Didn't catch any words — try again a little closer to the phone.");
      append(data.transcript || "");
    } catch (e) {
      setError(`${e instanceof Error ? e.message : "Transcription failed"}. Switched to the browser recogniser — tap the mic again.`);
    } finally {
      setPhase("idle");
      setLevel(0);
    }
  };

  const start = async () => {
    setError(null);
    baseRef.current = transcript.trim();
    if (engine === "gnani") {
      try {
        recRef.current = await startRecording(() => void stopGnani());
        setSeconds(0);
        setPhase("recording");
      } catch {
        setError("Microphone permission is needed to record. You can also type below.");
      }
      return;
    }
    if (engine === "browser") {
      const l = listen(lang, {
        onText: (finalText, interimText) => {
          append(finalText);
          setInterim(interimText);
        },
        onError: (msg) => setError(msg),
        onEnd: () => {
          setPhase("idle");
          setInterim("");
          listenRef.current = null;
        },
      });
      if (l) {
        listenRef.current = l;
        setPhase("recording");
        setSeconds(0);
      }
    }
  };

  const stop = () => {
    if (engine === "gnani" || recRef.current) void stopGnani();
    else listenRef.current?.stop();
  };

  const langMeta = SPEECH_LANGS.find((l) => l.code === lang);

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Language you will speak">
        {SPEECH_LANGS.map((l) => (
          <button
            key={l.code}
            role="radio"
            aria-checked={l.code === lang}
            disabled={phase !== "idle"}
            onClick={() => {
              onLang(l.code);
              setGnaniFailed(false);
              setError(null);
            }}
            className={`border-2 px-3.5 py-1.5 text-base font-semibold transition ${l.code === lang ? "border-kala bg-kala text-kora-light" : "border-kala/30 bg-white hover:border-kala"}`}
          >
            {l.label}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-4">
        <button
          onClick={phase === "recording" ? stop : start}
          disabled={phase === "transcribing" || engine === "none"}
          aria-label={phase === "recording" ? "Stop recording" : "Start recording"}
          className={`grid h-20 w-20 flex-none place-items-center border-2 border-kala text-white transition disabled:opacity-50 ${phase === "recording" ? "recording-ring bg-rani" : "bg-kala shadow-[4px_4px_0_0_var(--rani)] hover:bg-rani"}`}
          style={phase === "recording" && engine === "gnani" ? { transform: `scale(${1 + level * 0.12})` } : undefined}
        >
          {phase === "recording" ? <Icon name="stop" className="h-8 w-8" /> : phase === "transcribing" ? <span className="condensed text-3xl font-bold">…</span> : <Icon name="mic" className="h-9 w-9" />}
        </button>
        <div className="min-w-0">
          <div className="text-lg font-bold">
            {phase === "recording"
              ? `ଶୁଣୁଛି… Listening ${engine === "gnani" ? `${seconds.toFixed(0)}s / ${MAX_SECONDS}s` : ""}`
              : phase === "transcribing"
                ? "Transcribing with Gnani…"
                : "ଟିପନ୍ତୁ ଓ କହନ୍ତୁ · Tap and speak"}
          </div>
          <p className="text-sm text-muted">Your name, village, the weave, cotton or silk, and how many days it took.</p>
          <div className="mt-1.5">
            {engine === "gnani" ? (
              <Chip tone="nila">Gnani Vachana · {langMeta?.en}</Chip>
            ) : engine === "browser" ? (
              <Chip>
                Browser speech · {langMeta?.en}
                {lang === "or-IN" && status?.gnani.configured ? " (Gnani doesn't support Odia yet)" : ""}
              </Chip>
            ) : (
              <Chip tone="warn">Speech not supported in this browser — please type</Chip>
            )}
          </div>
        </div>
      </div>

      {error && <p className="mt-3 border-l-4 border-haldi bg-haldi/10 px-3 py-2 text-sm">{error}</p>}

      <div className="mt-4">
        <textarea
          className={`${inputCls} min-h-28 text-lg leading-relaxed`}
          value={transcript + (interim ? ` ${interim}` : "")}
          onChange={(e) => onTranscript(e.target.value)}
          placeholder="ମୋ ନାମ… / मेरा नाम… / My name is…  (you can also type)"
          lang={lang.slice(0, 2)}
          aria-label="What you said"
        />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <Button
            variant="soft"
            onClick={() => {
              onLang(sample.voice.lang);
              onTranscript(sample.voice.text);
              setError(null);
            }}
          >
            <Icon name="arrow" className="h-4 w-4" /> Use sample voice note
          </Button>
          {transcript && (
            <button className="text-sm text-muted underline" onClick={() => onTranscript("")}>
              Clear
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
