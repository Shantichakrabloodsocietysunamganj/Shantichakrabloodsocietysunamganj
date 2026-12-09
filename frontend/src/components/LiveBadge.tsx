"use client";

import { useLang } from "@/lib/useLang";
import { tr } from "@/lib/i18n";
import { localeOf } from "@/lib/format";

// লাইভ সংযোগের ছোট ইন্ডিকেটর — সবুজ পালস = রিয়েল-টাইম চালু
export default function LiveBadge({
  live,
  lastUpdated,
  en = false,
  className = "",
}: {
  live: boolean;
  lastUpdated?: number;
  en?: boolean;
  className?: string;
}) {
  const lang = useLang();
  const time = lastUpdated
    ? new Date(lastUpdated).toLocaleTimeString(localeOf(lang), {
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${
        live ? "bg-success-50 dark:bg-success-950 text-success dark:text-success-300" : "bg-surface-2 text-ink-3"
      } ${className}`}
      title={time ? (en ? `Updated ${time}` : `আপডেট: ${time}`) : undefined}
    >
      <span className="relative flex h-2 w-2">
        {live && (
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success-500 opacity-70" />
        )}
        <span
          className={`relative inline-flex h-2 w-2 rounded-full ${live ? "bg-success-500" : "bg-ink-3"}`}
        />
      </span>
      {live ? tr("LIVE", lang) : tr("Auto-refresh", lang)}
    </span>
  );
}
