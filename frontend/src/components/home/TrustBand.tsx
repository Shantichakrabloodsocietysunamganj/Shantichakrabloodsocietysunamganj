import type { Lang } from "@/lib/i18n";
import { BadgeCheck, CalendarDays, Handshake, Siren } from "lucide-react";
import { tr } from "@/lib/i18n";

// বিশ্বাসযোগ্যতা ও সততা ব্যাজ — homepage trust strip (এক লাইন, app-style)
export default function TrustBand({
  lang,
}: {
  lang: Lang;
  donorCount?: number;
  requestCount?: number;
}) {
  const en = lang === "en";
  const items = [
    { icon: BadgeCheck, label: tr("Voluntary society", lang) },
    { icon: Siren, label: en ? "Emergency directory" : "জরুরি ডিরেক্টরি" },
    { icon: Handshake, label: tr("Volunteer-run", lang) },
    { icon: CalendarDays, label: tr("Since 2024", lang) },
  ];

  return (
    <section className="border-y border-line bg-surface">
      <div className="container-page flex flex-wrap items-center justify-center gap-x-6 gap-y-3 py-4">
        {items.map((it) => (
          <span
            key={it.label}
            className="inline-flex items-center gap-2 text-ui-xs font-semibold text-ink-2"
          >
            <it.icon
              className="h-4 w-4 text-brand"
              strokeWidth={1.9}
              aria-hidden="true"
            />
            {it.label}
          </span>
        ))}
      </div>
    </section>
  );
}
