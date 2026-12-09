"use client";

// ভয়েস বাছাই প্যানেল — ইংরেজি মোডে ব্রাউজারের কণ্ঠের তালিকা ও পিন করা ভয়েস।
// বাংলায় Google TTS চলে, তাই সেখানে শুধু ব্যাখ্যা দেখানো হয়।
// components/AIAssistant.tsx থেকে আলাদা করা।
import { tr, type Lang } from "@/lib/i18n";

type Props = {
  en: boolean;
  lang: Lang;
  voices: SpeechSynthesisVoice[];
  pinned: string;
  onPin: (uri: string) => void;
};

export default function VoicePanel({ en, lang, voices, pinned, onPin }: Props) {
  return (
              <div className="max-h-48 origin-top animate-panel-in overflow-y-auto border-b border-line bg-brand-50 dark:bg-brand-950/60 px-3 py-2 text-xs">
      <div className="mb-1.5 flex items-center justify-between">
        <p className="font-bold text-brand">
          {tr("Voice", lang)}
        </p>
        <p className="text-xs text-ink-3">
          {tr("Bangla: Google female voice", lang)}
        </p>
      </div>
      {en ? (
        voices.length === 0 ? (
          <p className="py-2 text-center text-ink-3">
            {tr("No voices loaded yet…", lang)}
          </p>
        ) : (
          <div className="space-y-0.5">
            {voices.slice(0, 12).map((v) => {
              const isPinned =
                pinned === v.voiceURI || pinned === v.name;
              return (
                <button
                  key={v.voiceURI}
                  onClick={() => onPin(v.voiceURI)}
                  className={`flex w-full items-center justify-between rounded-md px-2 py-1 text-left transition ${isPinned ? "bg-brand-200 dark:bg-brand-950 text-brand-900" : "hover:bg-surface text-ink-2"}`}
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
            {voices.length > 12 && (
              <p className="pt-1 text-center text-xs text-ink-3">
                +{voices.length - 12} more…
              </p>
            )}
            {pinned && (
              <button
                onClick={() => onPin(pinned)}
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
  );
}
