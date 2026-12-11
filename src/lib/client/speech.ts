/**
 * Browser speech recognition (Web Speech API). Used for Odia, which Gnani
 * does not support yet, and as a fallback when Gnani isn't configured.
 */

type SR = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};

function ctor(): (new () => SR) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export const browserSpeechAvailable = () => ctor() !== null;

export type Listening = { stop: () => void };

export function listen(
  lang: string,
  handlers: { onText: (finalText: string, interim: string) => void; onError: (msg: string) => void; onEnd: () => void },
): Listening | null {
  const C = ctor();
  if (!C) return null;
  const r = new C();
  r.lang = lang;
  r.continuous = true;
  r.interimResults = true;
  let finalText = "";
  r.onresult = (e) => {
    let interim = "";
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const res = e.results[i];
      if (res.isFinal) finalText += (finalText ? " " : "") + res[0].transcript.trim();
      else interim += res[0].transcript;
    }
    handlers.onText(finalText, interim);
  };
  r.onerror = (e) => {
    const map: Record<string, string> = {
      "not-allowed": "Microphone permission was denied.",
      "language-not-supported": "This browser can't recognise this language. Please type instead.",
      network: "Speech recognition needs an internet connection.",
      "no-speech": "Didn't hear anything — try again closer to the phone.",
    };
    handlers.onError(map[e.error] || `Speech recognition error: ${e.error}`);
  };
  r.onend = handlers.onEnd;
  r.start();
  return { stop: () => r.stop() };
}

/** Speak text with the device voice (fallback for Gnani TTS). */
export function speakWithBrowser(text: string, lang: string): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  const voice = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang.slice(0, 2).toLowerCase()));
  if (voice) u.voice = voice;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
  return true;
}
