import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  SERVICES,
  serviceBadge,
  serviceDesc,
  serviceTitle,
} from "@/data/services";
import type { Lang } from "@/lib/i18n";
import { tr } from "@/lib/i18n";
import SectionHeading from "@/components/ui/SectionHeading";
import ServiceIcon from "@/components/ui/ServiceIcon";

export default function ServicesPreview({ lang }: { lang: Lang }) {
  const tx = (s: string) => tr(s, lang);
  const previewIds = [
    "match",
    "request-blood",
    "donors",
    "compatibility",
    "track",
    "sos",
    "guide",
    "eligibility",
  ];
  const items = previewIds
    .map((id) => SERVICES.find((s) => s.id === id))
    .filter((s): s is (typeof SERVICES)[number] => Boolean(s));

  return (
    <section className="container-page py-12 sm:py-16">
      <SectionHeading
        align="left"
        eyebrow={tx("নতুন সেবা")}
        title={tx("যা জীবন বাঁচাতে সময় কমায়")}
        subtitle={tx(
          "জরুরি রক্ত থেকে দাতা নিবন্ধন, সামঞ্জস্যতা যাচাই, অনুরোধ ট্র্যাক ও SOS শেয়ার — যা লাগবে, এখানেই।",
        )}
        action={{ href: "/services", label: tx("সব সেবা") }}
      />
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((s) => {
          const badge = serviceBadge(s, lang);
          return (
            <Link
              key={s.id}
              href={s.href}
              className="group flex h-full flex-col rounded-2xl border border-line bg-surface p-4 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-card"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-tint text-brand-600">
                  <ServiceIcon name={s.icon} className="h-5 w-5" />
                </span>
                {badge && (
                  <span className="rounded-full bg-blood-50 px-2 py-0.5 text-[10px] font-bold uppercase text-blood-600">
                    {badge}
                  </span>
                )}
              </div>
              <h3 className="mt-3 font-display text-ui-base font-bold text-ink">
                {serviceTitle(s, lang)}
              </h3>
              <p className="mt-1 flex-1 text-ui-sm leading-relaxed text-ink-2">
                {serviceDesc(s, lang)}
              </p>
              <span className="mt-2 inline-flex items-center gap-1 text-ui-xs font-semibold text-brand-600">
                {tx("খুলুন →")}
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
