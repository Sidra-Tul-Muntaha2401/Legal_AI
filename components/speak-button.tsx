"use client";
import { Square, Volume2 } from "lucide-react";
import { useEffect, useState } from "react";

import type { Lang } from "@/types/api";

/** Read text aloud with the browser's built-in speech (free, runs on the user's device). Urdu needs an Urdu voice installed. */
export function SpeakButton({ text, lang }: { text: string; lang: Lang }) {
  const [speaking, setSpeaking] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  useEffect(() => () => window.speechSynthesis?.cancel(), []);
  if (typeof window === "undefined" || !("speechSynthesis" in window) || !text) return null;

  function toggle() {
    const synth = window.speechSynthesis;
    if (speaking) {
      synth.cancel();
      setSpeaking(false);
      return;
    }
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const want = lang === "ur" ? "ur" : "en";
    const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith(want));
    u.lang = lang === "ur" ? "ur-PK" : "en-US";
    if (voice) u.voice = voice;
    setNote(lang === "ur" && !voice ? "No Urdu voice found on this device; it may read with the wrong accent or stay silent. Chrome on Android and Edge usually have one." : null);
    u.onend = u.onerror = () => setSpeaking(false);
    setSpeaking(true);
    synth.speak(u);
  }

  return (
    <span className="inline-flex flex-col">
      <button
        type="button"
        onClick={toggle}
        className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium text-primary hover:bg-accent"
        aria-label={speaking ? "Stop reading" : lang === "ur" ? "Listen in Urdu" : "Listen"}
      >
        {speaking ? <Square className="size-3.5" aria-hidden /> : <Volume2 className="size-3.5" aria-hidden />}
        {speaking ? "Stop" : lang === "ur" ? "سنیں" : "Listen"}
      </button>
      {note && <span className="max-w-xs text-[11px] text-amber-700">{note}</span>}
    </span>
  );
}
