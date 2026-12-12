"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { floatingSlot, useCookieBannerVisible } from "@/components/ui/useCookieBanner";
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
import { cleanForSpeech } from "@/components/ai/speech";
import { localReply } from "@/lib/reply";
import { useVoiceEngine } from "@/components/ai/useVoiceEngine";
import QuickReplies from "@/components/ai/QuickReplies";
import VoicePanel from "@/components/ai/VoicePanel";

export default function AIAssistant() {
  const router = useRouter();
  const lang = useLang();
  const en = lang === "en";
  const [open, setOpen] = useState(false);
  // কুকি-ব্যানার খোলা থাকলে বাটনটা তার উপরে ওঠে — নইলে দুটো এক জায়গায় পড়ে
  const cookieBanner = useCookieBannerVisible();
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const [followUp, setFollowUp] = useState<string[]>(FOLLOWUPS.default);
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const {
    activeVoiceName,
    pinnedVoice,
    pinVoice,
    englishVoices,
    voice,
  } = useVoiceEngine({ en });
  const [voicePanelOpen, setVoicePanelOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const recogRef = useRef<any>(null);
  const speakRef = useRef<number | null>(null);

  const greet: Msg = {
    from: "bot",
    text: tr(
      "Assalamu Alaikum! I'm Shanti, an AI helper. I can try to answer questions about blood requests, donors, and the site. Type / for shortcuts.",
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
      const recognition = recogRef.current;
      recogRef.current = null;
      recognition?.abort();
      setListening(false);
      speakRef.current = null;
      setSpeakingIdx(null);
    }
  }, [open]);

  useEffect(() => () => {
    recogRef.current?.abort();
    window.speechSynthesis?.cancel();
  }, []);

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

  // Speech recognition is activated only by the user. The browser may use
  // an external recognition service, as disclosed beside the input.
  const startVoice = () => {
    setVoiceError("");
    if (listening) {
      recogRef.current?.stop();
      return;
    }
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      setVoiceError(en ? "Voice input is not supported in this browser." : "এই ব্রাউজারে ভয়েস ইনপুট সমর্থিত নয়।");
      return;
    }
    const recog = new SR();
    recog.lang = en ? "en-US" : "bn-BD";
    recog.interimResults = false;
    recog.onstart = () => { if (recogRef.current === recog) setListening(true); };
    recog.onend = () => {
      if (recogRef.current === recog) { setListening(false); recogRef.current = null; }
    };
    recog.onerror = (event: { error?: string }) => {
      if (recogRef.current !== recog) return;
      setListening(false);
      if (event.error === "aborted") return;
      setVoiceError(en ? "Voice input failed. Check microphone permission or type instead." : "ভয়েস ইনপুট চালু হয়নি। মাইক্রোফোনের অনুমতি যাচাই করুন অথবা লিখে পাঠান।");
    };
    recog.onresult = (event: any) => {
      if (recogRef.current === recog) setInput(event.results[0][0].transcript);
    };
    recogRef.current = recog;
    try { recog.start(); } catch {
      recogRef.current = null;
      setVoiceError(en ? "Voice input could not start. Please type instead." : "ভয়েস ইনপুট চালু হয়নি। অনুগ্রহ করে লিখে পাঠান।");
    }
  };

  // Speak only using a voice marked local by the browser. Never send text in
  // a third-party URL or silently switch to an unrelated language.
  const speak = (text: string, idx: number) => {
    setVoiceError("");
    window.speechSynthesis?.cancel();
    if (speakRef.current === idx) {
      speakRef.current = null;
      setSpeakingIdx(null);
      return;
    }
    const cleaned = cleanForSpeech(text);
    if (!cleaned) return;
    if (!window.speechSynthesis || !voice) {
      speakRef.current = null;
      setSpeakingIdx(null);
      setVoiceError(en ? "No local English voice is available. Please read the text instead." : "এই ডিভাইসে স্থানীয় বাংলা ভয়েস পাওয়া যায়নি। অনুগ্রহ করে লেখা পড়ুন।");
      return;
    }
    const utterance = new SpeechSynthesisUtterance(cleaned);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = 0.98;
    speakRef.current = idx;
    setSpeakingIdx(idx);
    const finish = () => {
      if (speakRef.current === idx) { speakRef.current = null; setSpeakingIdx(null); }
    };
    utterance.onend = finish;
    utterance.onerror = (event) => {
      if (speakRef.current !== idx || event.error === "interrupted" || event.error === "canceled") return;
      finish();
      setVoiceError(en ? "Audio playback failed. Please read the text instead." : "অডিও চালানো যায়নি। অনুগ্রহ করে লেখা পড়ুন।");
    };
    try { window.speechSynthesis.speak(utterance); } catch {
      finish();
      setVoiceError(en ? "Audio playback failed. Please read the text instead." : "অডিও চালানো যায়নি। অনুগ্রহ করে লেখা পড়ুন।");
    }
  };

  const clearChat = () => {
    setMsgs([greet]);
    setFollowUp(FOLLOWUPS.default);
    localStorage.removeItem("shanti-chat");
    window.speechSynthesis?.cancel();
    const recognition = recogRef.current;
    recogRef.current = null;
    recognition?.abort();
    setListening(false);
    setVoiceError("");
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
      <div
        className={`group fixed right-6 z-floating flex items-center transition-[bottom] duration-200 ${floatingSlot(0, cookieBanner)}`}
      >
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
        <div
          className={`fixed right-4 z-floating flex w-[min(23rem,calc(100vw-2rem))] h-[min(30rem,calc(100dvh-9rem))] origin-bottom-right animate-panel-in flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl sm:right-6 ${floatingSlot(0, cookieBanner)}`}
        >
          {/* Header */}
          <div className="flex items-center justify-between bg-brand-800 px-4 py-3 text-white">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-brand-700">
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
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 text-white transition hover:bg-white/25"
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
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 text-white transition hover:bg-white/25"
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

          {/* Voice picker panel */}
          {voicePanelOpen && (
            <VoicePanel
              en={en}
              lang={lang}
              voices={englishVoices}
              pinned={pinnedVoice}
              onPin={pinVoice}
            />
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
                      className="mt-2 inline-flex rounded-lg bg-brand-50 dark:bg-brand-950 px-3 py-1.5 text-xs font-bold text-brand dark:text-brand-300 hover:bg-brand-100"
                    >
                      {m.cta.label}
                    </button>
                  )}
                  {/* TTS button on bot messages */}
                  {m.from === "bot" && m.text.length > 10 && (
                    <button
                      onClick={() => speak(m.text, i)}
                      title={en ? "Listen using a local browser voice" : "ডিভাইসের স্থানীয় ভয়েসে শুনুন"}
                      className={`mt-1.5 inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold transition ${speakingIdx === i ? "animate-pulse bg-brand-100 dark:bg-brand-950 text-brand dark:text-brand-300" : "text-brand hover:bg-brand-50 hover:text-brand"}`}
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
          <QuickReplies
            items={msgs.length <= 1 ? SUGGESTIONS : followUp}
            lang={lang}
            onPick={(reply) => send(reply.replace(/^[^\s]+\s/, ""))}
          />

          {/* Input */}
          <div className="border-t border-line bg-surface p-2.5">
            <p className="mb-2 text-xs text-ink-3">{en ? "Messages are saved in this browser and may be sent to an AI provider. Voice input may be processed by your browser provider. Avoid personal or health details." : "বার্তা এই ব্রাউজারে সংরক্ষিত হয় এবং AI সরবরাহকারীর কাছে যেতে পারে। ভয়েস ইনপুট ব্রাউজার সরবরাহকারীর মাধ্যমে প্রক্রিয়াকৃত হতে পারে। ব্যক্তিগত বা স্বাস্থ্যতথ্য দেবেন না।"}</p>
            {voiceError && <p role="status" className="mb-2 text-xs text-blood">{voiceError}</p>}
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
                aria-label={listening ? (en ? "Stop voice input" : "ভয়েস ইনপুট বন্ধ করুন") : (en ? "Start voice input" : "ভয়েস ইনপুট শুরু করুন")}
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
