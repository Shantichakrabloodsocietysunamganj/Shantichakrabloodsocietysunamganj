"use client";

// =====================================================================
//  ভয়েস ইঞ্জিন — Web Speech API দিয়ে বাংলা/ইংরেজি মহিলা কণ্ঠ বাছাই।
//
//  বাংলায় Google Translate TTS (আসল মহিলা কণ্ঠ, সব ব্রাউজারে চলে),
//  ইংরেজিতে ব্রাউজারের ভয়েস। আগে এই ~২০০ লাইন AIAssistant.tsx-এর ভেতরেই
//  ছিল; এখন হুক হিসেবে আলাদা, তাই ভয়েস-লজিক বদলালে UI ছুঁতে হয় না।
// =====================================================================

import { useCallback, useEffect, useRef, useState } from "react";

/** @param en ইন্টারফেস ইংরেজিতে কি না — ভয়েস বাছাই এর উপর নির্ভর করে */
export function useVoiceEngine({ en }: { en: boolean }) {
  const [activeVoiceName, setActiveVoiceName] = useState<string>("");
  const [pinnedVoice, setPinnedVoice] = useState<string>("");
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);

  // Detect whether a voice is female by name heuristic
  const isFemaleName = (name: string): boolean =>
    /female|woman|zira|sara|hazel|susan|linda|samantha|victoria|karen|moira|fiona|tessa|allison|ava|sophie|helena|paulina|polly|vicki|veena|lekha|shelby|princess|nabanita|tanishaa|tanisha|tanushri|bansuri|ritu|shreya|kajal|piya|tara|mayuri|google\s*বাংলা|মহিলা|নারী|মেয়ে/i.test(
      name,
    );

  // Auto-select the best Female Bengali voice (prioritizing Bangladeshi bn-BD pronunciation, Microsoft Nabanita / Tanisha type neural voices)
  // Returns { voice, isFemale }
  const pickVoice = useCallback((): {
    voice: SpeechSynthesisVoice | undefined;
    isFemale: boolean;
  } => {
    const voices = voicesRef.current;
    if (!voices?.length) return { voice: undefined, isFemale: false };

    // If user has manually pinned a voice, respect it (English mode only —
    // Bangla mode uses Google Translate TTS regardless, since Web Speech bn voices
    // are mostly male on most platforms)
    if (en) {
      try {
        const pinned =
          typeof window !== "undefined"
            ? localStorage.getItem("shanti-voice-en")
            : null;
        if (pinned) {
          const found = voices.find(
            (v) => v.voiceURI === pinned || v.name === pinned,
          );
          if (found)
            return { voice: found, isFemale: isFemaleName(found.name) };
        }
      } catch {
        /* ignore */
      }
    }

    const scoreVoice = (v: SpeechSynthesisVoice): number => {
      const name = (v.name || "").toLowerCase();
      const vLang = (v.lang || "").toLowerCase();
      const uri = (v.voiceURI || "").toLowerCase();
      const combined = `${name} ${vLang} ${uri}`;

      if (en) {
        if (!vLang.startsWith("en") && !combined.includes("english"))
          return -10000;
        if (
          /guy|christopher|ryan|george|david|mark|wavenet-b|wavenet-d|standard-b|standard-d|neural2-b|neural2-d|\bmale\b/i.test(
            combined,
          )
        ) {
          return -5000;
        }
        let score = 0;
        if (
          /samantha|aria|jenny|sonia|natasha|victoria|zira|hazel|susan|google.*us.*english|female/i.test(
            combined,
          )
        )
          score += 1000;
        if (/natural|neural|online|wavenet|google/i.test(combined))
          score += 300;
        if (v.default) score += 50;
        return score;
      } else {
        const isBangla =
          vLang.startsWith("bn") ||
          combined.includes("bangla") ||
          combined.includes("bengali") ||
          combined.includes("বাংলা");
        if (!isBangla) return -10000;

        // Heavily penalize male Bengali voices (Microsoft Pradeep, Microsoft Bashkar, Wavenet-B/D, male keywords)
        if (
          /pradeep|bashkar|bhaskar|wavenet-b|wavenet-d|standard-b|standard-d|neural2-b|neural2-d|\bmale\b|পুরুষ|ছেলে/i.test(
            combined,
          )
        ) {
          return -5000;
        }

        let score = 0;
        // Priority 1: Bangladeshi pronunciation / accent (bn-BD)
        const isBangladeshi =
          vLang.includes("bn-bd") ||
          vLang.includes("bn_bd") ||
          combined.includes("bangladesh") ||
          combined.includes("বাংলাদেশ") ||
          combined.includes("-bd");
        const isIndianBangla =
          vLang.includes("bn-in") ||
          vLang.includes("bn_in") ||
          combined.includes("india") ||
          combined.includes("ভারত") ||
          combined.includes("-in");

        if (isBangladeshi) {
          score += 2000; // Highest priority: Bangladeshi accent
        } else if (isIndianBangla) {
          score += 1000; // Second priority: Indian Bengali
        } else {
          score += 500; // General Bengali
        }

        // Priority 2: Microsoft Nabanita / Tanisha type and top Female Bengali voices
        if (combined.includes("nabanita")) {
          score += 1500; // Microsoft Nabanita Online / Neural (Bangladesh bn-BD Female #1)
        } else if (combined.includes("tanisha")) {
          score += 1200; // Microsoft Tanisha Online / Neural (India bn-IN Female #2)
        } else if (
          /amrita|lekha|sampa|wavenet-a|wavenet-c|neural2-a|neural2-c|standard-a|standard-c|google\s*বাংলা|google.*bengali|female|নারী|মহিলা|মেয়ে/i.test(
            combined,
          )
        ) {
          score += 800; // Other high-quality female Bengali voices
        }

        // Priority 3: Natural / Neural / Online engine quality
        if (/natural|neural|online|wavenet|google|azure|edge/i.test(combined)) {
          score += 300;
        }
        if (v.default) score += 50;
        if (v.localService) score += 20;

        return score;
      }
    };

    const sorted = [...voices].sort((a, b) => scoreVoice(b) - scoreVoice(a));
    const best = sorted[0];
    if (best && scoreVoice(best) > -5000) {
      return {
        voice: best,
        isFemale:
          isFemaleName(best.name) ||
          !/male|guy|pradeep|bashkar|bhaskar|wavenet-b|wavenet-d/i.test(
            best.name,
          ),
      };
    }
    const fallback =
      voices.find((v) =>
        en
          ? v.lang?.toLowerCase().startsWith("en")
          : v.lang?.toLowerCase().startsWith("bn"),
      ) ?? voices[0];
    return {
      voice: fallback,
      isFemale: fallback ? isFemaleName(fallback.name) : false,
    };
  }, [en]);

  // Load available TTS voices — async on most browsers, retry up to 2s
  useEffect(() => {
    const load = () => {
      const v = window.speechSynthesis?.getVoices?.() ?? [];
      if (v.length) {
        voicesRef.current = v;
        const { voice } = pickVoice();
        if (voice?.name) setActiveVoiceName(voice.name);
      }
    };
    // Load pinned voice from localStorage (English mode only)
    try {
      const p = localStorage.getItem("shanti-voice-en");
      if (p) setPinnedVoice(p);
    } catch {
      /* ignore */
    }
    load();
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.addEventListener("voiceschanged", load);
      const t1 = setTimeout(load, 100);
      const t2 = setTimeout(load, 500);
      const t3 = setTimeout(load, 1500);
      return () => {
        window.speechSynthesis.removeEventListener("voiceschanged", load);
        clearTimeout(t1);
        clearTimeout(t2);
        clearTimeout(t3);
      };
    }
  }, [en, pickVoice]);

  // List of English voices (for the picker dropdown)
  const englishVoices = voicesRef.current.filter((v) =>
    (v.lang || "").toLowerCase().startsWith("en"),
  );
  const pinVoice = (uri: string) => {
    try {
      if (pinnedVoice === uri) {
        localStorage.removeItem("shanti-voice-en");
        setPinnedVoice("");
      } else {
        localStorage.setItem("shanti-voice-en", uri);
        setPinnedVoice(uri);
      }
      // Re-resolve active voice name
      const { voice } = pickVoice();
      if (voice?.name) setActiveVoiceName(voice.name);
    } catch {
      /* ignore */
    }
  };

  return {
    voicesRef,
    activeVoiceName,
    setActiveVoiceName,
    pinnedVoice,
    pinVoice,
    englishVoices,
    isFemaleName,
    pickVoice,
  };
}
