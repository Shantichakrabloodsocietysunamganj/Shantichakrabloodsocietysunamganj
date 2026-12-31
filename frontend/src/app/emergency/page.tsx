import type { Metadata } from "next";
import Link from "next/link";
import SectionHeading from "@/components/ui/SectionHeading";
import Reveal from "@/components/Reveal";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import { site } from "@/data/site";
import {
  nationalHotlines,
  sunamganjFacilities,
  ambulanceSteps,
} from "@/data/emergency";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { getSettings } from "@/lib/settings";
import { verifiedDaysAgo, isEmergencyStale } from "@/lib/emergencyVerified";
import { num, shortDate } from "@/lib/format";
import { absoluteUrl } from "@/lib/site-url";
import ServiceIcon from "@/components/ui/ServiceIcon";
import { Card } from "@/components/ui/Card";
import EmergencyFacilities from "./EmergencyFacilities";
import CallLink from "@/components/CallLink";
import ToolView from "@/components/ToolView";
import { Callout } from "@/components/ui/Callout";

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

export default async function EmergencyPage() {
  const lang = await getLang();
  const settings = await getSettings();
  const verifiedOn = settings.emergency_verified_on;
  const verifiedDays = verifiedDaysAgo(verifiedOn);
  const stale = isEmergencyStale(verifiedOn);
  const tx = (v: string) => tr(v, lang);
  const sadarPhone = sunamganjFacilities[0]?.phones[0] ?? site.phone;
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
          ? "Hospitals, blood banks, ambulances and national hotlines in one place. Call ahead to confirm the service is open."
          : "হাসপাতাল, ব্লাড ব্যাংক, অ্যাম্বুলেন্স ও জাতীয় হটলাইন এক জায়গায়। বেরোনোর আগে ফোন করে সেবা চালু আছে কি না নিশ্চিত করে নিন।"}
      />

      {/* নম্বরগুলো কবে যাচাই করা হয়েছে — তারিখ না থাকলে কিছু দেখানো হয় না,
          বানানো তারিখ কখনো নয়। পুরোনো হলে স্পষ্ট সতর্কতা। */}
      {verifiedOn && (
        <Reveal className="mx-auto mt-6 max-w-3xl">
          <div
            className={`flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl px-4 py-3 text-sm ring-1 ${
              stale
                ? "bg-amber-50 text-amber-900 ring-amber-200 dark:bg-amber-950/40 dark:text-amber-100 dark:ring-amber-900/50"
                : "bg-success-50 text-success-900 ring-success-200 dark:bg-success-950/40 dark:text-success-100 dark:ring-success-900/50"
            }`}
          >
            <span className="font-semibold">
              {lang === "en" ? "Directory last verified: " : "তালিকা সর্বশেষ যাচাই: "}
              {shortDate(verifiedOn, lang)}
            </span>
            {settings.emergency_verified_by && (
              <span className="opacity-90">
                · {lang === "en" ? "by " : "যাচাই করেছেন "}
                {settings.emergency_verified_by}
              </span>
            )}
            {verifiedDays !== null && (
              <span className="opacity-80">
                ·{" "}
                {verifiedDays === 0
                  ? lang === "en"
                    ? "today"
                    : "আজ"
                  : lang === "en"
                    ? `${num(verifiedDays, "en")} days ago`
                    : `${num(verifiedDays, "bn")} দিন আগে`}
              </span>
            )}
            {stale && (
              <span className="w-full font-medium">
                {lang === "en"
                  ? "This is getting old — call ahead before you travel."
                  : "তালিকা পুরোনো হয়ে যাচ্ছে — যাওয়ার আগে অবশ্যই ফোন করে নম্বর মিলিয়ে নিন।"}
              </span>
            )}
          </div>
        </Reveal>
      )}

      {/* ⚠️ সতর্ক বার্তা */}
      <Reveal className="mx-auto mt-8 max-w-3xl">
        <Callout tone="blood" title={lang === "en" ? "Emergency first" : "জরুরি সেবা আগে"}>
            <span className="font-bold">
              {lang === "en" ? "National emergency number: " : "জাতীয় জরুরি নম্বর: "}
              <CallLink
                phone="999"
                facilityType="hotline"
                district=""
                className="underline underline-offset-2"
              >
                {tx("৯৯৯")}
              </CallLink>
              {lang === "en" ? " — police, fire and ambulance, free of charge." : " — পুলিশ, ফায়ার সার্ভিস ও অ্যাম্বুলেন্স, সম্পূর্ণ বিনামূল্যে।"}
            </span>{" "}
            {lang === "en" ? "For blood-request coordination, call the society: " : "রক্তের অনুরোধ সমন্বয়ের জন্য সমিতির নম্বর: "}
            <CallLink
              phone={site.phone}
              facilityType="society"
              district=""
              className="font-semibold underline underline-offset-2"
            >
              {site.phone}
            </CallLink>
            {lang === "en" ? " — for urgent blood needs." : " — জরুরি রক্তের প্রয়োজনে।"}
        </Callout>
      </Reveal>

      <Reveal className="mx-auto mt-5 max-w-3xl">
        <Callout tone="info">
          {lang === "en" ? "If someone is in immediate danger, call 999 first — this page is a directory, not an emergency service. Numbers and opening hours change; a quick call saves a wasted trip." : "কারও জীবন ঝুঁকিতে থাকলে আগে ৯৯৯-এ ফোন করুন — এই পাতা কেবল নম্বরের তালিকা, জরুরি সেবা নয়। ফোন নম্বর ও খোলার সময় বদলাতে পারে; যাওয়ার আগে একবার ফোন করে নিলে সময় নষ্ট হবে না।"}
        </Callout>
      </Reveal>

      {/* এক ট্যাপে সবচেয়ে দরকারি তিনটি কল */}
      <section aria-labelledby="quick-call" className="mx-auto mt-6 max-w-4xl">
        <h2 id="quick-call" className="sr-only">{tx("দ্রুত কল")}</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <CallLink
            phone="999"
            facilityType="hotline"
            district=""
            className="flex min-h-24 flex-col justify-center gap-1 rounded-2xl bg-blood-600 px-5 py-4 text-white shadow-card transition-colors hover:bg-blood-700"
          >
            <span className="text-xs font-bold uppercase tracking-wide text-white/85">
              {tx("জাতীয় জরুরি সেবা")}
            </span>
            <span className="font-display text-2xl font-extrabold tracking-wide">
              {tx("৯৯৯")}
            </span>
            <span className="text-xs text-white/85">
              {tx("পুলিশ · ফায়ার · অ্যাম্বুলেন্স")}
            </span>
          </CallLink>
          <CallLink
            phone={sadarPhone}
            facilityType="hospital"
            district="সুনামগঞ্জ"
            className="flex min-h-24 flex-col justify-center gap-1 rounded-2xl bg-surface px-5 py-4 text-ink ring-1 ring-line transition-colors hover:bg-tint"
          >
            <span className="text-xs font-bold text-brand">{tx("সুনামগঞ্জ সদর হাসপাতাল")}</span>
            <span className="font-display text-lg font-bold">{sadarPhone}</span>
            <span className="text-xs text-ink-2">{tx("ব্লাড ব্যাংক হিসেবে তালিকাভুক্ত")}</span>
          </CallLink>
          <CallLink
            phone={site.phone}
            facilityType="society"
            district="সুনামগঞ্জ"
            className="flex min-h-24 flex-col justify-center gap-1 rounded-2xl bg-surface px-5 py-4 text-ink ring-1 ring-line transition-colors hover:bg-tint"
          >
            <span className="text-xs font-bold text-brand">{tx("সমিতি · রক্তসহায়তা")}</span>
            <span className="font-display text-lg font-bold">{site.phone}</span>
            <span className="text-xs text-ink-2">{tx("রক্তের অনুরোধ সমন্বয়")}</span>
          </CallLink>
        </div>
      </section>

      {/* জাতীয় হটলাইন */}
      <div className="mt-14">
        <h2 className="font-display text-xl font-bold text-ink">{tx("☎️ জাতীয় জরুরি হটলাইন")}</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {nationalHotlines.map((h, i) => (
            <Reveal key={h.number} delay={i * 70}>
              <CallLink
                phone={h.number}
                facilityType="hotline"
                district=""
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
              </CallLink>
            </Reveal>
          ))}
        </div>
      </div>

      <EmergencyFacilities />

      {/* অ্যাম্বুলেন্স */}
      <div className="mt-14">
        <h2 className="font-display text-xl font-bold text-ink">
          {tx("অ্যাম্বুলেন্স কীভাবে পাবেন?")}
        </h2>
        <div className="mt-5 grid gap-5 md:grid-cols-3">
          {ambulanceSteps.map((s, i) => (
            <Card key={s.title} className="relative p-5 pt-6">
              <span className="absolute -top-3 left-5 flex h-7 w-7 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">
                {i + 1}
              </span>
              <p className="font-semibold text-ink">{tx(s.title)}</p>
              <p className="mt-2 text-sm leading-relaxed text-ink-2">{tx(s.desc)}</p>
            </Card>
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
            <Link data-track="emergency_request_start" href="/request-blood" className="btn-primary bg-surface text-brand">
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
