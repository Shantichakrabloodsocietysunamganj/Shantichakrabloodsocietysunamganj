import type { Metadata } from "next";
import Link from "next/link";
import SectionHeading from "@/components/ui/SectionHeading";
import Reveal from "@/components/Reveal";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import { site } from "@/data/site";
import {
  nationalHotlines,
  sunamganjFacilities,
  sunamganjNote,
  sylhetFacilities,
  ambulanceSteps,
  facilityTypeLabel,
  facilityTypeIcon,
  type Facility,
} from "@/data/emergency";
import { telHref } from "@/lib/format";
import { tr, type Lang } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { absoluteUrl } from "@/lib/site-url";
import ServiceIcon from "@/components/ui/ServiceIcon";
import { MapPin, PhoneCall } from "lucide-react";

export async function generateMetadata(): Promise<Metadata> {
  // স্ট্যাটিক metadata কুকি পড়তে পারে না — তাই ইংরেজি বেছে নিলেও
  // ব্রাউজার ট্যাব/বুকমার্ক/সার্চে বাংলা শিরোনামই থেকে যেত।
  const lang = await getLang();
  return {
    title: lang === "en" ? "Emergency Directory" : "জরুরি ডিরেক্টরি ও রক্তসেবা (Emergency Directory)",
    description:
      "Emergency blood support, hospitals, blood banks, and ambulance hotline directory across Sunamganj and Sylhet Division by Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ).",
    alternates: { canonical: "/emergency" },
    openGraph: {
      title:
        lang === "en" ? "Emergency Directory | Shantichakra Blood Society Sunamganj" : "জরুরি ডিরেক্টরি ও রক্তসেবা (Emergency Directory) | Shantichakra Blood Society Sunamganj",
      description:
        "Emergency blood support, hospitals, blood banks, and ambulance hotline directory across Sunamganj and Sylhet Division by Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ).",
      url: absoluteUrl("/emergency"),
      type: "website",
    },
  };
}

function FacilityCard({ f, lang }: { f: Facility; lang: Lang }) {
  const tx = (v: string) => tr(v, lang);
  return (
    <div className="card flex h-full flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-semibold leading-snug text-ink">{tx(f.name)}</h3>
        {f.bloodBank && (
          <span className="shrink-0 rounded-full bg-blood-50 dark:bg-blood-950 px-2.5 py-1 text-xs font-semibold text-blood dark:text-blood-300 ring-1 ring-blood-200">
            {tx("ব্লাড ব্যাংক হিসেবে তালিকাভুক্ত")}
          </span>
        )}
      </div>
      <p className="mt-1.5 flex items-center gap-1 text-sm text-ink-2">
        <MapPin className="h-3.5 w-3.5 shrink-0 text-ink-3" strokeWidth={1.8} aria-hidden="true" />
        {tx(f.area)}
      </p>
      <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-3">
        <ServiceIcon name={facilityTypeIcon[f.type]} className="h-3.5 w-3.5 shrink-0" />
        {tx(facilityTypeLabel[f.type])}
        {f.note ? ` • ${tx(f.note)}` : ""}
      </p>
      <div className="mt-auto flex flex-wrap gap-2 pt-4">
        {f.phones.map((p) => (
          <a
            key={p}
            href={`tel:${telHref(p)}`}
            className="btn-outline btn-sm gap-1.5 text-sm font-semibold"
          >
            <PhoneCall className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
            {p}
          </a>
        ))}
      </div>
    </div>
  );
}

export default async function EmergencyPage() {
  const lang = await getLang();
  const tx = (v: string) => tr(v, lang);
  return (
    <div className="container-page py-12">
      <Breadcrumbs
        items={[
          { name: tx("হোম"), href: "/" },
          { name: tx("জরুরি ডিরেক্টরি"), href: "/emergency" },
        ]}
      />
      <SectionHeading
        as="h1"
        eyebrow={tx("জরুরি ডিরেক্টরি")}
        title={tx("জরুরি নম্বর, হাসপাতাল ও ব্লাড ব্যাংক")}
        subtitle={lang === "en"
          ? "Public-source contact details are listed for reference; not every number or facility detail has been independently verified. Confirm current services before relying on them."
          : "জনস্বার্থে সংগৃহীত যোগাযোগের তথ্য এখানে তালিকাভুক্ত; প্রতিটি নম্বর বা প্রতিষ্ঠানের তথ্য স্বাধীনভাবে যাচাই করা হয়নি। নির্ভর করার আগে বর্তমান সেবা নিশ্চিত করুন।"}
      />

      {/* ⚠️ সতর্ক বার্তা */}
      <Reveal className="mx-auto mt-8 max-w-3xl">
        <div className="flex flex-col items-center gap-3 rounded-2xl bg-blood-500 px-6 py-5 text-center text-white shadow-lg sm:flex-row sm:text-left">
          <ServiceIcon name="Ambulance" className="h-7 w-7 shrink-0" strokeWidth={1.6} />
          <p className="text-sm leading-relaxed">
            <span className="font-bold">
              {lang === "en" ? "Listed emergency number (not independently verified): " : "ডিরেক্টরিতে তালিকাভুক্ত জরুরি নম্বর (স্বাধীনভাবে যাচাই করা নয়): "}
              <a href="tel:999" className="underline underline-offset-2">
                {tx("৯৯৯")}
              </a>
              {lang === "en" ? " — check current official guidance before relying on it." : " — নির্ভর করার আগে বর্তমান সরকারি নির্দেশনা যাচাই করুন।"}
            </span>{" "}
            {lang === "en" ? "Organization contact listed for blood-request coordination: " : "রক্ত-অনুরোধ সমন্বয়ের জন্য তালিকাভুক্ত সংগঠনের যোগাযোগ: "}
            <a href={`tel:${site.phone}`} className="font-semibold underline underline-offset-2">
              {site.phone}
            </a>
            {lang === "en" ? " — donor availability and response are not guaranteed." : " — দাতা পাওয়া বা সাড়া নিশ্চিত নয়।"}
          </p>
        </div>
      </Reveal>

      <div className="mx-auto mt-5 max-w-3xl rounded-xl border border-line bg-surface-2 p-4 text-sm leading-relaxed text-ink-2" role="note">
        {lang === "en" ? "This directory is for reference, not emergency guidance. Contact numbers, opening hours, ambulance access, facility status and blood-bank availability have not been independently verified; confirm details through current official sources before relying on them or travelling." : "এই ডিরেক্টরি তথ্যসূত্র, জরুরি নির্দেশনা নয়। যোগাযোগ নম্বর, খোলা থাকার সময়, অ্যাম্বুলেন্স, প্রতিষ্ঠানের অবস্থা ও ব্লাড ব্যাংকের প্রাপ্যতা স্বাধীনভাবে যাচাই করা হয়নি; নির্ভর করা বা যাওয়ার আগে বর্তমান সরকারি সূত্রে নিশ্চিত করুন।"}
      </div>

      {/* জাতীয় হটলাইন */}
      <div className="mt-14">
        <h2 className="font-display text-xl font-bold text-ink">{tx("☎️ জাতীয় জরুরি হটলাইন")}</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {nationalHotlines.map((h, i) => (
            <Reveal key={h.number} delay={i * 70}>
              <a
                href={`tel:${h.number}`}
                className="card group flex h-full flex-col items-center p-6 text-center transition hover:border-line-strong hover:shadow-card-hover"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-tint text-brand">
                <ServiceIcon name={h.icon} className="h-5 w-5" />
              </span>
                <span className="mt-3 font-display text-2xl font-extrabold tracking-wide text-blood group-hover:underline">
                  {h.number}
                </span>
                <span className="mt-1 font-semibold text-ink">{tx(h.name)}</span>
                <span className="mt-1.5 text-xs leading-relaxed text-ink-2">{tx(h.desc)}</span>
              </a>
            </Reveal>
          ))}
        </div>
      </div>

      {/* সুনামগঞ্জ জেলা */}
      <div className="mt-14">
        <h2 className="font-display text-xl font-bold text-ink">{tx("সুনামগঞ্জ জেলা")}</h2>
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          {sunamganjFacilities.map((f) => (
            <FacilityCard key={f.name} f={f} lang={lang} />
          ))}
          <div className="card flex h-full flex-col justify-center bg-surface-2 p-5">
            <p className="font-semibold text-ink">{tx("উপজেলা স্বাস্থ্য কমপ্লেক্স")}</p>
            <p className="mt-2 text-sm leading-relaxed text-ink-2">{tx(sunamganjNote)}</p>
          </div>
        </div>
      </div>

      {/* সিলেটের হাসপাতাল ও ব্লাড ব্যাংক */}
      <div className="mt-14">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold text-ink">
            {tx("সিলেটের হাসপাতাল ও ব্লাড ব্যাংক")}
          </h2>
          <span className="rounded-full bg-surface-2 px-3 py-1 text-xs font-medium text-ink-2">
            {lang === "en" ? "Blood-bank information requires confirmation" : "ব্লাড ব্যাংকের তথ্য নিশ্চিত করুন"}
          </span>
        </div>
        <div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {sylhetFacilities.map((f, i) => (
            <Reveal key={f.name} delay={i * 50}>
              <FacilityCard f={f} lang={lang} />
            </Reveal>
          ))}
        </div>
      </div>

      {/* অ্যাম্বুলেন্স */}
      <div className="mt-14">
        <h2 className="font-display text-xl font-bold text-ink">
          {tx("অ্যাম্বুলেন্স কীভাবে পাবেন?")}
        </h2>
        <div className="mt-5 grid gap-5 md:grid-cols-3">
          {ambulanceSteps.map((s, i) => (
            <div key={s.title} className="card relative p-5 pt-6">
              <span className="absolute -top-3 left-5 flex h-7 w-7 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">
                {i + 1}
              </span>
              <p className="font-semibold text-ink">{tx(s.title)}</p>
              <p className="mt-2 text-sm leading-relaxed text-ink-2">{tx(s.desc)}</p>
            </div>
          ))}
        </div>
      </div>

      {/* রক্ত লাগলে CTA */}
      <Reveal className="mt-14">
        <div className="rounded-2xl bg-gradient-to-r from-brand-700 to-brand-600 px-6 py-10 text-center text-white">
          <h2 className="font-display text-2xl font-bold">{tx("জরুরি রক্ত প্রয়োজন?")}</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-white/80">
            {lang === "en" ? "You may post a request and contact the organization. A response cannot be guaranteed." : "আপনি অনুরোধ পোস্ট ও সংগঠনের সঙ্গে যোগাযোগ করতে পারেন। সাড়া পাওয়া নিশ্চিত নয়।"}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link href="/request-blood" className="btn-primary bg-surface text-brand">
              {tx("রক্তের অনুরোধ করুন")}
            </Link>
            <Link
              href="/donors"
              className="btn-outline border-white/40 text-white hover:!bg-white/15"
            >
              {tx("রক্তদাতা খুঁজুন")}
            </Link>
          </div>
        </div>
      </Reveal>

      {/* দায়মুক্তি */}
      <p className="mx-auto mt-10 max-w-2xl text-center text-xs leading-relaxed text-ink-3">
        {tx(
          "এই ডিরেক্টরির নম্বরগুলো জনস্বার্থে উন্মুক্ত উৎস থেকে সংগৃহীত। কোনো নম্বর পরিবর্তিত বা ভুল মনে হলে অনুগ্রহ করে",
        )}{" "}
        <Link href="/contact" className="font-semibold text-brand hover:underline">
          {tx("আমাদের জানান")}
        </Link>{" "}
        {tx("— তথ্য যাচাই করে তারপর সংশোধন করা হবে।")}
      </p>
    </div>
  );
}
