import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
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
import ServiceBadge from "@/components/ui/ServiceBadge";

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

  const [lead, ...rest] = items;

  return (
    <section className="container-page py-12 sm:py-16">
      <SectionHeading
        align="left"
        eyebrow={tx("নতুন সেবা")}
        title={tx("জরুরি প্রয়োজনে প্রাসঙ্গিক তথ্য ও পৃষ্ঠা খুঁজুন")}
        subtitle={tx(
          "Browse links for emergency information, donor registration, compatibility guidance, request records, and SOS sharing. Service availability and response are not guaranteed.",
        )}
        action={{ href: "/services", label: tx("সব সেবা") }}
      />

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {/* ---- প্রধান (ফিচার্ড) কার্ড — বড়, নির্দেশমূলক, একটাই ---- */}
        {lead && (
          <Link
            href={lead.href}
            className="group relative flex h-full flex-col overflow-hidden rounded-2xl bg-brand-gradient p-5 text-white shadow-card transition-all duration-200 hover:shadow-card-hover sm:col-span-2"
          >
            <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
            <div className="flex items-start justify-between gap-2">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25">
                <ServiceIcon name={lead.icon} className="h-5 w-5" />
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-ui-xs font-bold ring-1 ring-white/25">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                {lang === "en" ? "Start here" : "এখান থেকে শুরু"}
              </span>
            </div>
            <h3 className="mt-3 font-display text-title font-extrabold">
              {serviceTitle(lead, lang)}
            </h3>
            <p className="mt-1.5 flex-1 text-ui-sm leading-relaxed text-white/85">
              {serviceDesc(lead, lang)}
            </p>
            <span className="mt-3 inline-flex items-center gap-1.5 text-ui-sm font-bold">
              {tx("খুলুন →")}
              <ArrowRight
                className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </span>
          </Link>
        )}

        {rest.map((s) => {
          const badge = serviceBadge(s, lang);
          return (
            <Link
              key={s.id}
              href={s.href}
              className="group flex h-full flex-col rounded-2xl border border-line bg-surface p-4 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-card"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-tint text-brand transition-colors group-hover:bg-brand-600 group-hover:text-white">
                  <ServiceIcon name={s.icon} className="h-5 w-5" />
                </span>
                {badge && <ServiceBadge label={badge} />}
              </div>
              <h3 className="mt-3 font-display text-ui-base font-bold text-ink group-hover:text-brand">
                {serviceTitle(s, lang)}
              </h3>
              <p className="mt-1 flex-1 text-ui-sm leading-relaxed text-ink-2">
                {serviceDesc(s, lang)}
              </p>
              <span className="mt-2 inline-flex items-center gap-1 text-ui-xs font-semibold text-brand">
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
