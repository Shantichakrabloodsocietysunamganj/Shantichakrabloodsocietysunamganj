"use client";

import { useRouter } from "next/navigation";
import type { Lang } from "@/lib/i18n";

// BN/EN ভাষা টগল — cookie সেট করে পেজ রিফ্রেশ করে
export default function LanguageToggle({ lang }: { lang: Lang }) {
  const router = useRouter();

  const set = (l: Lang) => {
    if (l === lang) return;
    document.cookie = `lang=${l};path=/;max-age=31536000;samesite=lax`;
    router.refresh();
  };

  return (
    <div
      className="inline-flex items-center rounded-lg border border-line bg-surface-2 p-0.5"
      role="group"
      aria-label="ভাষা / Language"
    >
      {(["bn", "en"] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => set(l)}
          aria-pressed={lang === l}
          aria-label={l === "bn" ? "বাংলা" : "English"}
          className={`min-h-8 min-w-9 rounded-md px-2 text-[11px] font-bold uppercase tracking-wide transition-colors ${
            lang === l ? "bg-surface text-brand-700 shadow-xs" : "text-ink-3 hover:text-ink"
          }`}
        >
          {l === "bn" ? "বাং" : "EN"}
        </button>
      ))}
    </div>
  );
}
