import type { Lang } from "@/lib/i18n";
import { BadgeCheck, CalendarDays, Clock, Gift, Handshake } from "lucide-react";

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
    { icon: BadgeCheck, label: en ? "Voluntary society" : "স্বেচ্ছাসেবী সংগঠন" },
    { icon: Clock, label: en ? "24/7 support" : "২৪/৭ সেবা" },
    { icon: Handshake, label: en ? "Volunteer-run" : "স্বেচ্ছাসেবক পরিচালিত" },
    { icon: Gift, label: en ? "100% free" : "১০০% ফ্রি" },
    { icon: CalendarDays, label: en ? "Since 2024" : "২০২৪ থেকে" },
  ];

  return (
    <section className="border-y border-line bg-surface">
      <div className="container-page flex flex-wrap items-center justify-center gap-x-6 gap-y-3 py-4">
        {items.map((it) => (
          <span
            key={it.label}
            className="inline-flex items-center gap-2 text-ui-xs font-semibold text-ink-2"
          >
            <it.icon className="h-4 w-4 text-brand-600" strokeWidth={1.9} aria-hidden="true" />
            {it.label}
          </span>
        ))}
      </div>
    </section>
  );
}
