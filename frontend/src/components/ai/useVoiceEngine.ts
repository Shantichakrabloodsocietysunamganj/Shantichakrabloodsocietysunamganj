"use client";

import { useEffect, useState } from "react";
import { selectLocalVoice } from "./local-voice";

/** Device/browser voices only. No network text-to-speech fallback is used. */
export function useVoiceEngine({ en }: { en: boolean }) {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [pinnedVoice, setPinnedVoice] = useState("");
  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    const load = () => setVoices(synth.getVoices());
    try { setPinnedVoice(localStorage.getItem("shanti-voice-en") ?? ""); } catch { /* storage unavailable */ }
    load();
    synth.addEventListener("voiceschanged", load);
    return () => synth.removeEventListener("voiceschanged", load);
  }, []);

  const voice = selectLocalVoice(voices, en ? "en" : "bn", en ? pinnedVoice : "");
  const englishVoices = voices.filter((v) => v.localService && v.lang.toLowerCase().startsWith("en"));
  const pinVoice = (uri: string) => {
    const next = pinnedVoice === uri ? "" : uri;
    setPinnedVoice(next);
    try {
      if (next) localStorage.setItem("shanti-voice-en", next);
      else localStorage.removeItem("shanti-voice-en");
    } catch { /* storage unavailable */ }
  };
  return { voice, activeVoiceName: voice?.name ?? "", pinnedVoice, pinVoice, englishVoices };
}
