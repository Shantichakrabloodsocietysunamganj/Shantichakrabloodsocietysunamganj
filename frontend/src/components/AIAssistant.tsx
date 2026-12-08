"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { tr } from "@/lib/i18n";
import { useLang } from "@/lib/useLang";
import { Sparkles } from "lucide-react";
import { localeOf } from "@/lib/format";
import {
  FOLLOWUPS,
  KB,
  SHORTCUTS,
  type Msg,
} from "@/components/ai/knowledge";
import { chunkForTTS, cleanForSpeech } from "@/components/ai/speech";
import { localReply } from "@/lib/reply";

export default function AIAssistant() {
  const router = useRouter();
  const lang = useLang();
  const en = lang === "en";
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [listening, setListening] = useState(false);
  const [followUp, setFollowUp] = useState<string[]>(FOLLOWUPS.default);
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const [activeVoiceName, setActiveVoiceName] = useState<string>("");
  const [voicePanelOpen, setVoicePanelOpen] = useState(false);
  const [pinnedVoice, setPinnedVoice] = useState<string>("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const recogRef = useRef<any>(null);
  const speakRef = useRef<number | null>(null);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const audioRefs = useRef<HTMLAudioElement[]>([]);

  const greet: Msg = {
    from: "bot",
    text: tr(
      "Assalamu Alaikum! I'm Shanti, your AI helper. Need blood, find a donor, or have a question? I'm always here. Type / for shortcuts.",
      lang,
    ),
    time: Date.now(),
  };
  const [msgs, setMsgs] = useState<Msg[]>([greet]);

  // Persist chat
  useEffect(() => {
    try {
      const s = localStorage.getItem("shanti-chat");
      if (s) {
        const p = JSON.parse(s);
        if (Array.isArray(p) && p.length) setMsgs(p);
      }
    } catch {}
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem("shanti-chat", JSON.stringify(msgs.slice(-20)));
    } catch {}
  }, [msgs]);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const area = scrollRef.current;
      if (!area) return;
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      area.scrollTo({
        top: area.scrollHeight,
        behavior: reduceMotion ? "auto" : "smooth",
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [msgs, open, typing]);
  useEffect(() => {
    if (!open) {
      window.speechSynthesis?.cancel();
      audioRefs.current.forEach((a) => {
        a.pause();
        a.currentTime = 0;
      });
      audioRefs.current = [];
    }
  }, [open]);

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


  const send = async (text: string) => {
    const q = text.trim();
    if (!q || typing) return;
    // Quick shortcuts
    const sc = SHORTCUTS[q.toLowerCase()];
    if (sc) {
      setMsgs((m) => [
        ...m,
        { from: "user", text: q, time: Date.now() },
        {
          from: "bot",
          text: en ? `Taking you there… →` : `নিয়ে যাচ্ছি… →`,
          time: Date.now(),
        },
      ]);
      router.push(sc);
      return;
    }

    // Snapshot the *current* msgs before adding the user message — the new user
    // message gets pushed after, so the history we send is what existed plus the
    // new question (same as before, just explicit).
    const userMsg: Msg = { from: "user", text: q, time: Date.now() };
    const botMsg: Msg = { from: "bot", text: "", time: Date.now() };
    setMsgs((m) => [...m, userMsg, botMsg]);
    setInput("");
    setTyping(true);

    const history = [...msgs, userMsg].slice(-10).map((m) => ({
      role: m.from === "user" ? "user" : "assistant",
      content: m.text,
    }));

    // Try streaming first (SSE) so the user sees tokens as they arrive
    let streamed = false;
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream",
        },
        body: JSON.stringify({ messages: history, stream: true }),
      });
      if (
        res.ok &&
        res.body &&
        res.headers.get("content-type")?.includes("text/event-stream")
      ) {
        streamed = true;
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buf = "";
        let acc = "";
        // botMsg index = msgs.length + 1 (we just added user + bot)
        // We need to find the bot message we just added and update it.
        setTyping(false);
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += decoder.decode(value, { stream: true });
          let idx;
          while ((idx = buf.indexOf("\n\n")) !== -1) {
            const event = buf.slice(0, idx);
            buf = buf.slice(idx + 2);
            const lines = event.split("\n");
            const ev = lines
              .find((l) => l.startsWith("event:"))
              ?.slice(6)
              .trim();
            const dataLine = lines
              .find((l) => l.startsWith("data:"))
              ?.slice(5)
              .trim();
            if (!dataLine) continue;
            if (ev === "token") {
              try {
                const { t } = JSON.parse(dataLine);
                if (typeof t === "string") acc += t;
              } catch {
                /* skip */
              }
            } else if (ev === "error") {
              streamed = false; // fall through to local
              break;
            }
          }
          if (!streamed) break;
          // Update the streaming bot message
          setMsgs((cur) => {
            const next = [...cur];
            // Find the most recent bot message that's empty (the one we just appended)
            for (let i = next.length - 1; i >= 0; i--) {
              if (
                next[i].from === "bot" &&
                next[i].text === "" &&
                next[i].time === botMsg.time
              ) {
                next[i] = { ...next[i], text: acc };
                break;
              }
            }
            return next;
          });
        }
        // After stream ends, ensure the bot message has the full accumulated text
        if (streamed && acc) {
          setMsgs((cur) => {
            const next = [...cur];
            for (let i = next.length - 1; i >= 0; i--) {
              if (next[i].from === "bot" && next[i].time === botMsg.time) {
                if (!next[i].text) next[i] = { ...next[i], text: acc };
                break;
              }
            }
            return next;
          });
          return;
        }
      }
    } catch {
      /* fall through to non-streaming */
    }

    // Non-streaming fallback
    if (!streamed) {
      let answer = "";
      let cta: Msg["cta"];
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: history }),
        });
        const data = await res.json();
        if (res.ok && data.reply) answer = data.reply;
        else {
          const fb = localReply(q, lang);
          answer = fb.msg.text;
          cta = fb.msg.cta;
        }
      } catch {
        const fb = localReply(q, lang);
        answer = fb.msg.text;
        cta = fb.msg.cta;
      }
      setTyping(false);
      setMsgs((cur) => {
        const next = [...cur];
        for (let i = next.length - 1; i >= 0; i--) {
          if (next[i].from === "bot" && next[i].time === botMsg.time) {
            next[i] = { ...next[i], text: answer, cta };
            break;
          }
        }
        return next;
      });
    } else {
      setTyping(false);
    }
  };

  // Voice input
  const startVoice = () => {
    const SR =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    if (!SR) {
      setMsgs((m) => [
        ...m,
        {
          from: "bot",
          text: tr("Voice input not supported in this browser.", lang),
          time: Date.now(),
        },
      ]);
      return;
    }
    const recog = new SR();
    recog.lang = lang === "en" ? "en-US" : "bn-BD";
    recog.interimResults = false;
    recog.onstart = () => setListening(true);
    recog.onend = () => setListening(false);
    recog.onresult = (e: any) => {
      const t = e.results[0][0].transcript;
      setInput(t);
    };
    recog.start();
    recogRef.current = recog;
  };

  // Text-to-speech — Google Translate TTS for Bangla (real female voice), Web Speech API for English
  const speak = (text: string, idx: number) => {
    // Stop any ongoing speech/audio
    window.speechSynthesis?.cancel();
    audioRefs.current.forEach((a) => {
      a.pause();
      a.currentTime = 0;
    });
    audioRefs.current = [];
    if (speakRef.current === idx) {
      speakRef.current = null;
      setSpeakingIdx(null);
      return;
    }

    const cleaned = cleanForSpeech(text);
    if (!cleaned) return;

    speakRef.current = idx;
    setSpeakingIdx(idx);

    // ── BANGLA MODE: Google Translate TTS (real female Bangla voice, works everywhere) ──
    if (!en) {
      // Split text into sentence-sized chunks for Google TTS — splits at
      // Bangla danda (।) and other sentence terminators for natural pacing.
      const chunks = chunkForTTS(cleaned, 180);

      // Create Audio elements for each chunk
      const audioElements: HTMLAudioElement[] = [];
      for (const chunk of chunks) {
        const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=bn&client=tw-ob&q=${encodeURIComponent(chunk)}`;
        audioElements.push(new Audio(url));
      }
      audioRefs.current = audioElements;

      // Play chunks sequentially
      let currentChunk = 0;
      const playNext = () => {
        if (speakRef.current !== idx) return; // stopped
        if (currentChunk >= audioElements.length) {
          speakRef.current = null;
          setSpeakingIdx(null);
          return;
        }
        const audio = audioElements[currentChunk];
        audio.onended = () => {
          currentChunk++;
          playNext();
        };
        audio.onerror = () => {
          speakRef.current = null;
          setSpeakingIdx(null);
        };
        audio.play().catch(() => {
          speakRef.current = null;
          setSpeakingIdx(null);
        });
      };

      playNext();
      return;
    }

    // ── ENGLISH MODE: Web Speech API (female voice available in most browsers) ──
    const u = new SpeechSynthesisUtterance(cleaned);
    const { voice, isFemale } = pickVoice();
    if (voice) {
      u.voice = voice;
      u.lang = voice.lang || "en-US";
      setActiveVoiceName(voice.name || "");
    } else {
      u.lang = "en-US";
    }
    u.pitch = 1.04;
    u.rate = 0.98;
    u.volume = 1;
    u.onend = () => {
      speakRef.current = null;
      setSpeakingIdx(null);
    };
    u.onerror = () => {
      speakRef.current = null;
      setSpeakingIdx(null);
    };
    window.speechSynthesis?.speak(u);
  };

  const clearChat = () => {
    setMsgs([greet]);
    setFollowUp(FOLLOWUPS.default);
    localStorage.removeItem("shanti-chat");
    window.speechSynthesis?.cancel();
    audioRefs.current.forEach((a) => {
      a.pause();
      a.currentTime = 0;
    });
    audioRefs.current = [];
    setSpeakingIdx(null);
    speakRef.current = null;
  };
  const SUGGESTIONS = en
    ? [
        "Need blood",
        "Find donor",
        "Become donor",
        "Shanti's Voice",
        "Contact",
        "Impact",
      ]
    : [
        "রক্ত লাগবে",
        "দাতা খুঁজুন",
        "রক্তদাতা হব",
        "শান্তির ভয়েস",
        "যোগাযোগ",
        "অর্জন",
      ];

  return (
    <>
      {/* z-floating sits above the sticky navbar but below the docked bottom
          nav and the sheets, so the opened menu never hides the button. */}
      <div className="group fixed bottom-24 right-6 z-floating flex items-center lg:bottom-6">
        <span className="pointer-events-none mr-2 max-w-[15rem] whitespace-normal rounded-full bg-surface px-3 py-1.5 text-xs font-semibold text-ink-2 opacity-0 shadow-float transition-opacity duration-200 group-hover:opacity-100">
          {tr("Shanti AI — ask about blood, donors & emergencies", lang)}
        </span>
        <button
          onClick={() => setOpen((v) => !v)}
          aria-label={tr("Shanti", lang)}
          className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-800 text-white shadow-float transition-colors hover:bg-brand-700"
        >
          <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full bg-success-500 ring-2 ring-white dark:ring-slate-900" />
          {open ? (
            <svg
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
            </svg>
          ) : (
            <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2l1.6 4.8L18.5 8l-4 3 1.5 5L12 13.5 8 16l1.5-5-4-3 4.9-1.2L12 2z" />
            </svg>
          )}
        </button>
      </div>

      {/* Chat panel */}
      {open && (
        <div className="fixed bottom-24 right-4 z-floating flex h-[30rem] w-[min(23rem,calc(100vw-2rem))] origin-bottom-right animate-panel-in flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl sm:right-6">
          {/* Header */}
          <div className="flex items-center justify-between bg-brand-800 px-4 py-3 text-white">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-surface text-brand-700">
                <Sparkles className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-bold leading-tight">
                  {tr("Shanti AI", lang)}
                </p>
                <p className="text-xs text-white/60">
                  {tr(
                    "Ask about blood, donors & emergencies • / for shortcuts",
                    lang,
                  )}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setVoicePanelOpen((v) => !v)}
                aria-label={tr("Voice settings", lang)}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface text-white transition hover:bg-surface"
                title={
                  `${tr("ভয়েস", lang)}: ${activeVoiceName || tr("অটো", lang)}`
                }
              >
                <svg
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"
                  />
                  <path
                    strokeLinecap="round"
                    d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v4M8 23h8"
                  />
                </svg>
              </button>
              <button
                onClick={clearChat}
                aria-label={tr("New chat", lang)}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface text-white transition hover:bg-surface"
                title={tr("Clear chat", lang)}
              >
                <svg
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"
                  />
                  <path strokeLinecap="round" d="M3 3v5h5" />
                </svg>
              </button>
            </div>
          </div>

          {/* Voice picker panel (English mode only — Bangla uses Google TTS) */}
          {voicePanelOpen && (
            <div className="max-h-48 origin-top animate-panel-in overflow-y-auto border-b border-line bg-brand-50/60 px-3 py-2 text-xs">
              <div className="mb-1.5 flex items-center justify-between">
                <p className="font-bold text-brand-800">
                  {tr("Voice", lang)}
                </p>
                <p className="text-xs text-ink-3">
                  {tr("Bangla: Google female voice", lang)}
                </p>
              </div>
              {en ? (
                englishVoices.length === 0 ? (
                  <p className="py-2 text-center text-ink-3">
                    {tr("No voices loaded yet…", lang)}
                  </p>
                ) : (
                  <div className="space-y-0.5">
                    {englishVoices.slice(0, 12).map((v) => {
                      const isPinned =
                        pinnedVoice === v.voiceURI || pinnedVoice === v.name;
                      return (
                        <button
                          key={v.voiceURI}
                          onClick={() => pinVoice(v.voiceURI)}
                          className={`flex w-full items-center justify-between rounded-md px-2 py-1 text-left transition ${isPinned ? "bg-brand-200 text-brand-900" : "hover:bg-surface text-ink-2"}`}
                        >
                          <span className="truncate">
                            {isPinned ? "✓ " : ""}
                            {v.name}
                          </span>
                          <span className="ml-2 shrink-0 text-xs text-ink-3">
                            {v.lang}
                          </span>
                        </button>
                      );
                    })}
                    {englishVoices.length > 12 && (
                      <p className="pt-1 text-center text-xs text-ink-3">
                        +{englishVoices.length - 12} more…
                      </p>
                    )}
                    {pinnedVoice && (
                      <button
                        onClick={() => pinVoice(pinnedVoice)}
                        className="mt-1 w-full rounded-md bg-surface-3 py-1 text-center text-xs text-ink-2 hover:bg-zinc-300"
                      >
                        {tr("↺ Reset to auto", lang)}
                      </button>
                    )}
                  </div>
                )
              ) : (
                <p className="py-1.5 text-center text-ink-3">
                  {tr("Voice selection works in English mode.", lang)}
                </p>
              )}
            </div>
          )}

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 space-y-2.5 overflow-y-auto scroll-smooth bg-surface-2/60 p-3"
          >
            {msgs.map((m, i) => (
              <div
                key={i}
                className={`flex flex-col ${m.from === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm ${m.from === "user" ? "bg-brand-600 text-white" : "bg-surface text-ink shadow-soft ring-1 ring-line"}`}
                >
                  <p className="whitespace-pre-line leading-relaxed">
                    {m.text}
                  </p>
                  {m.cta && (
                    <button
                      onClick={() => {
                        router.push(m.cta!.href);
                        setOpen(false);
                      }}
                      className="mt-2 inline-flex rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-700 hover:bg-brand-100"
                    >
                      {m.cta.label}
                    </button>
                  )}
                  {/* TTS button on bot messages */}
                  {m.from === "bot" && m.text.length > 10 && (
                    <button
                      onClick={() => speak(m.text, i)}
                      title={
                        en
                          ? `Listen (Female Voice: ${activeVoiceName || "Auto-selected bn-BD"})`
                          : `শান্তির মহিলা ভয়েসে শুনুন (${activeVoiceName ? activeVoiceName + " — " : ""}বাংলাদেশি উচ্চারণ নবনীতা/তনিশা টাইপ)`
                      }
                      className={`mt-1.5 inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold transition ${speakingIdx === i ? "animate-pulse bg-brand-100 text-brand-700" : "text-brand-500 hover:bg-brand-50 hover:text-brand-700"}`}
                    >
                      {speakingIdx === i ? (
                        <>
                          <span className="flex items-end gap-0.5">
                            <span className="block h-2.5 w-0.5 animate-pulse rounded-full bg-brand-500" />
                            <span
                              className="block h-3.5 w-0.5 animate-pulse rounded-full bg-brand-500"
                              style={{ animationDelay: "0.15s" }}
                            />
                            <span
                              className="block h-2 w-0.5 animate-pulse rounded-full bg-brand-500"
                              style={{ animationDelay: "0.3s" }}
                            />
                          </span>{" "}
                          {tr("Stop", lang)}
                        </>
                      ) : (
                        tr("Listen", lang)
                      )}
                    </button>
                  )}
                </div>
                <span className="mt-0.5 px-1 text-xs text-ink-3">
                  {new Date(m.time).toLocaleTimeString(localeOf(lang), { hour: "2-digit", minute: "2-digit" })}
                </span>
              </div>
            ))}
            {typing && (
              <div className="flex justify-start">
                <div className="flex items-center gap-1 rounded-2xl bg-surface px-4 py-3 shadow-soft ring-1 ring-line">
                  {[0, 1, 2].map((d) => (
                    <span
                      key={d}
                      className="h-2 w-2 animate-bounce rounded-full bg-brand-400"
                      style={{ animationDelay: `${d * 0.15}s` }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Follow-up suggestions */}
          <div className="flex flex-wrap gap-1.5 border-t border-line bg-surface px-2.5 pt-2">
            {(msgs.length <= 1 ? SUGGESTIONS : followUp).map((s) => (
              <button
                key={s}
                onClick={() => send(s.replace(/^[^\s]+\s/, ""))}
                className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700 hover:bg-brand-100"
              >
                {tr(s, lang)}
              </button>
            ))}
          </div>

          {/* Input */}
          <div className="border-t border-line bg-surface p-2.5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
              className="flex items-center gap-2"
            >
              <button
                type="button"
                onClick={startVoice}
                aria-label={tr("Voice", lang)}
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition ${listening ? "animate-pulse bg-blood-600 text-white" : "bg-surface-2 text-ink-3 hover:bg-surface-3"}`}
              >
                <svg
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"
                  />
                  <path
                    strokeLinecap="round"
                    d="M19 10v1a7 7 0 0 1-14 0v-1M12 18v4M8 22h8"
                  />
                </svg>
              </button>
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={tr("Type or / shortcuts…", lang)}
                className="input py-2 text-sm"
              />
              <button
                type="submit"
                aria-label={tr("Send", lang)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-brand-700 text-white hover:opacity-90"
              >
                <svg
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"
                  />
                </svg>
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
