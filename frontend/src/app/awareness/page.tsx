import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Droplets, HeartPulse, Salad, ShieldAlert, Siren } from "lucide-react";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import BloodGroupBadge from "@/components/BloodGroupBadge";
import { Card } from "@/components/ui/Card";
import { Callout } from "@/components/ui/Callout";
import { BLOOD_COMPATIBILITY, BLOOD_GROUPS } from "@/data/constants";
import { tr, type Lang } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { absoluteUrl } from "@/lib/site-url";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  const title = lang === "en" ? "Blood Awareness Center | Shantichakra" : "রক্ত সচেতনতা কেন্দ্র | শান্তিচক্র";
  const description =
    lang === "en"
      ? "General information about blood groups, donation eligibility, preparation, aftercare and common misconceptions. General education only — not medical advice."
      : "রক্তের গ্রুপ, রক্তদানের যোগ্যতা, প্রস্তুতি, পরবর্তী যত্ন ও সাধারণ ভুল ধারণা সম্পর্কে সাধারণ তথ্য। এটি শুধু সাধারণ শিক্ষামূলক তথ্য — চিকিৎসা পরামর্শ নয়।";
  return {
    title,
    description,
    alternates: { canonical: "/awareness" },
    openGraph: { title, description, url: absoluteUrl("/awareness"), type: "website" },
  };
}

type Section = {
  icon: "groups" | "eligibility" | "prepare" | "aftercare" | "myths" | "emergency";
  titleBn: string;
  titleEn: string;
  introBn: string;
  introEn: string;
  points: Array<{ bn: string; en: string }>;
};

const SECTIONS: Section[] = [
  {
    icon: "groups",
    titleBn: "রক্তের গ্রুপ ও সামঞ্জস্যতা",
    titleEn: "Blood groups and compatibility",
    introBn: "রক্তের লাল-কণিকা দেওয়ার ক্ষেত্রে O− গ্রুপকে সাধারণত ‘সর্বজনীন দাতা’ ও AB+ গ্রুপকে ‘সর্বজনীন গ্রহীতা’ বলা হয়। তবে শেষ সিদ্ধান্ত সবসময় হাসপাতাল বা ব্লাড ব্যাংকের পরীক্ষাই নেয়।",
    introEn: "For red-cell donation, O− is often called the “universal donor” and AB+ the “universal recipient”. The final decision always comes from hospital or blood-bank testing.",
    points: [
      {
        bn: "নিচের ছকটি একটি সরল ধারণা দেয় — কোন গ্রুপ কাকে রক্ত দিতে পারে বা কার কাছ থেকে নিতে পারে।",
        en: "The chart below gives a simple picture of who can donate to or receive from each group.",
      },
      {
        bn: "প্লাজমা ও প্লেটলেটের নিয়ম এর থেকে আলাদা হতে পারে, তাই কোন উপাদান দরকার হবে তা চিকিৎসকই ঠিক করবেন।",
        en: "Plasma and platelet rules can differ, so clinicians decide which component is needed.",
      },
      {
        bn: "গ্রুপ মিললেই রক্ত দেওয়া যায় না — ক্রসম্যাচ ও অন্যান্য পরীক্ষা হাসপাতাল বা ব্লাড ব্যাংকেই হয়।",
        en: "A matching group alone never clears a transfusion — crossmatching and other tests happen at the hospital or blood bank.",
      },
    ],
  },
  {
    icon: "eligibility",
    titleBn: "কে রক্ত দিতে পারবেন?",
    titleEn: "Who can donate blood?",
    introBn: "যোগ্যতা নির্ধারণের নির্দিষ্ট নিয়ম আছে, তবে এই পেজের তথ্য দিয়ে কেউ নিজেকে যোগ্য ঘোষণা করতে পারবেন না — শেষ সিদ্ধান্ত নেন চিকিৎসক ও ব্লাড ব্যাংক।",
    introEn: "Donation has specific eligibility rules, but nobody can declare themselves eligible from this page — clinicians and the blood bank make the final decision.",
    points: [
      { bn: "সাধারণত প্রাপ্তবয়স্ক, সুস্থ ও নির্দিষ্ট ওজনের ব্যক্তিরাই দানে বিবেচিত হন।", en: "Generally, healthy adults within a specified weight range are considered for donation." },
      { bn: "সম্প্রতি অসুস্থতা, অস্ত্রোপচার, টিকা, নতুন ওষুধ বা ঝুঁকিপূর্ণ আচরণের ক্ষেত্রে কিছুদিন বিরতি লাগতে পারে।", en: "Recent illness, surgery, vaccination, new medication or risk behaviour may require a temporary deferral." },
      { bn: "দানের পর সাধারণত অন্তত ৯০ দিন (৩ মাস) অপেক্ষা করতে হয় — এই সাইটের হিসাব শুধু প্রাথমিক অনুমান।", en: "After donating, people usually wait at least 90 days (3 months) — this site's calculation is only a rough estimate." },
      { bn: "সন্দেহ থাকলে দানের কেন্দ্রে জিজ্ঞেস করুন; আপনার নিরাপত্তাই সবার আগে।", en: "If unsure, ask at the donation centre — your safety comes first." },
    ],
  },
  {
    icon: "prepare",
    titleBn: "রক্তদানের আগে প্রস্তুতি",
    titleEn: "Preparing to donate",
    introBn: "সাধারণ প্রস্তুতি মানলে দান সহজ ও নিরাপদ হয়। কেন্দ্রের কর্মীদের নির্দেশনাই এখানে প্রাধান্য পাবে।",
    introEn: "Following general preparation makes donation easier and safer. The centre staff's instructions take priority here.",
    points: [
      { bn: "আগের রাতে পর্যাপ্ত ঘুম নিন এবং দানের দিন হালকা খাবার খান।", en: "Sleep well the night before and eat a light meal on the donation day." },
      { bn: "পর্যাপ্ত পানি পান করুন; খালি পেটে যাবেন না।", en: "Drink plenty of water; do not arrive on an empty stomach." },
      { bn: "সঙ্গে বৈধ পরিচয়পত্র রাখুন এবং আগের দানের তারিখ জানালে ভালো হয়।", en: "Bring valid identification and, if you can, your last donation date." },
      { bn: "ভারী ব্যায়াম বা মদ্যপান দানের আগে এড়িয়ে চলুন।", en: "Avoid heavy exercise or alcohol before donating." },
    ],
  },
  {
    icon: "aftercare",
    titleBn: "দানের পরে যত্ন",
    titleEn: "Aftercare after donation",
    introBn: "দানের পর কিছু সাধারণ যত্ন মানলে শরীর দ্রুত স্বাভাবিক অবস্থায় ফেরে। অস্বস্তি বাড়লে কেন্দ্রে জানান।",
    introEn: "A few general aftercare steps help the body settle quickly. Tell the centre if discomfort grows.",
    points: [
      { bn: "কিছুক্ষণ বসে বা শুয়ে বিশ্রাম নিন; মাথা ঘুরলে সঙ্গে সঙ্গে জানান।", en: "Rest sitting or lying down for a while; tell staff immediately if you feel dizzy." },
      { bn: "সেদিন পর্যাপ্ত পানি ও স্বাভাবিক খাবার খান।", en: "Drink enough water and eat normally that day." },
      { bn: "সেদিন ভারী ওজন তোলা ও কঠিন ব্যায়াম এড়িয়ে চলুন।", en: "Avoid lifting heavy weights and intense exercise that day." },
      { bn: "সূঁচের জায়গায় সামান্য ব্যথা বা দাগ স্বাভাবিক; লালচে ভাব বাড়লে বা রক্তপাত হলে কেন্দ্রে যোগাযোগ করুন।", en: "Mild soreness or a small mark at the needle site is normal; contact the centre if redness grows or bleeding occurs." },
    ],
  },
  {
    icon: "myths",
    titleBn: "সাধারণ ভুল ধারণা",
    titleEn: "Common misconceptions",
    introBn: "রক্তদান নিয়ে অনেক ভুল ধারণা মানুষকে থামিয়ে রাখে। সঠিক তথ্য জানুন, ভয় নয়।",
    introEn: "Many misconceptions stop people from donating. Know the facts, not the fear.",
    points: [
      { bn: "ভুল ধারণা: “রক্ত দিলে শরীর দুর্বল হয়ে যায়।” — আসল তথ্য: শরীর দ্রুত নতুন রক্ত তৈরি করে; সাধারণত দাতা কয়েক দিনে স্বাভাবিক অবস্থায় ফেরেন।", en: "Myth: “Donating weakens the body.” — Fact: the body replaces blood quickly; donors usually feel back to normal within days." },
      { bn: "ভুল ধারণা: “একবার দিলে বারবার দিতেই হবে।” — আসল তথ্য: কবে আবার দেবেন, সেটি সম্পূর্ণ আপনার সিদ্ধান্ত।", en: "Myth: “Once you donate, you must keep donating.” — Fact: whether and when to donate again is entirely your choice." },
      { bn: "ভুল ধারণা: “আমার গ্রুপ বিরল, তাই আমার রক্ত কাজে লাগবে না।” — আসল তথ্য: বিরল গ্রুপের রক্তই অনেক সময় সবচেয়ে বেশি দরকার হয়।", en: "Myth: “My group is rare, so my blood won't help.” — Fact: rare-group blood is often needed most urgently." },
      { bn: "ভুল ধারণা: “ফেসবুক পোস্ট দেখলেই দাতা পাওয়া নিশ্চিত।” — আসল তথ্য: পোস্ট শুধু যোগাযোগের পথ করে; দাতা পাওয়া নিশ্চিত নয়, হাসপাতালে সরাসরি যোগাযোগই নির্ভরযোগ্য।", en: "Myth: “Sharing a post guarantees a donor.” — Fact: a post only opens a path; donors are never guaranteed, and contacting a hospital directly is most reliable." },
    ],
  },
  {
    icon: "emergency",
    titleBn: "জরুরি অবস্থায় কী করবেন",
    titleEn: "What to do in an emergency",
    introBn: "রক্তের জরুরি প্রয়োজনে সময়মতো সঠিক পদক্ষেপই সবচেয়ে জরুরি। এই নির্দেশনা চিকিৎসা পরামর্শের বিকল্প নয়।",
    introEn: "In a blood emergency, timely correct steps matter most. This guidance is not a substitute for medical advice.",
    points: [
      { bn: "প্রথমে চিকিৎসকের কাছে নিশ্চিত হোন কোন গ্রুপ ও কত ইউনিট লাগবে এবং কবে লাগবে।", en: "First confirm with the doctor which group, how many units, and when they are needed." },
      { bn: "হাসপাতালের ব্লাড ব্যাংকের সঙ্গে সরাসরি যোগাযোগ করুন — তারাই আসল উৎস।", en: "Contact the hospital's blood bank directly — they are the real source." },
      { bn: "এই সাইটে অনুরোধ দিন যাতে কাছের দাতারা দেখতে পারেন, এবং অনুরোধের লিংকটি সংরক্ষণ করুন।", en: "Post a request here so nearby donors can see it, and keep the request link saved." },
      { bn: "অপরিচিত কাউকে টাকা পাঠাবেন না; রক্তের নামে প্রতারণা হলে সমিতিকে জানান।", en: "Never send money to a stranger; report anyone using blood requests to ask for money." },
    ],
  },
];

const ICONS = {
  groups: Droplets,
  eligibility: HeartPulse,
  prepare: Salad,
  aftercare: ShieldAlert,
  myths: BookOpen,
  emergency: Siren,
} as const;

function pick(point: { bn: string; en: string }, lang: Lang): string {
  return lang === "en" ? point.en : point.bn;
}

export default async function AwarenessPage() {
  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  const en = lang === "en";

  return (
    <>
      <Breadcrumbs
        items={[
          { name: tx("হোম"), href: "/" },
          { name: tx("রক্ত সচেতনতা কেন্দ্র"), href: "/awareness" },
        ]}
      />
      <div className="container-page py-8 sm:py-12">
        <header className="rounded-3xl border border-line bg-app-hero p-5 sm:p-7">
          <span className="eyebrow">{tx("Blood awareness center")}</span>
          <h1 className="page-title mt-3">{en ? "Blood awareness center" : "রক্ত সচেতনতা কেন্দ্র"}</h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-ink-2">
            {tx("General information about blood groups, eligibility, preparation, aftercare and misconceptions — so you can donate safely and help confidently.")}
          </p>
          <Callout tone="info" className="mt-5">
            {tx("This page is general education only, not medical advice. Whether someone may donate or receive blood is decided by qualified medical staff and the blood bank after testing.")}
          </Callout>
        </header>

        <section aria-label={tx("Blood group compatibility chart")} className="mt-7">
          <h2 className="font-display text-xl font-bold text-ink">{en ? "Who can donate to whom" : "কে কাকে রক্ত দিতে পারেন"}</h2>
          <p className="mt-1 text-sm leading-6 text-ink-2">
            {tx("A simplified red-cell chart for general education. Plasma and platelets follow different rules, and a hospital or blood bank decides suitability.")}
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {BLOOD_GROUPS.map((group) => {
              const rel = BLOOD_COMPATIBILITY[group];
              return (
                <Card key={group} className="p-4">
                  <div className="flex items-center gap-2">
                    <BloodGroupBadge group={group} />
                    <span className="text-sm font-semibold text-ink">
                      {en ? "Can donate to" : "দিতে পারেন"}: {rel.canDonateTo.join(", ")}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-ink-2">
                    {en ? "Can receive from" : "নিতে পারেন"}: {rel.canReceiveFrom.join(", ")}
                  </p>
                </Card>
              );
            })}
          </div>
          <p className="mt-3">
            <Link href="/compatibility" className="btn-outline min-h-11">
              {tx("Open the compatibility checker")}
            </Link>{" "}
            <Link href="/eligibility" className="btn-outline min-h-11">
              {tx("Check donation eligibility")}
            </Link>
          </p>
        </section>

        <div className="mt-10 space-y-6">
          {SECTIONS.map((section) => {
            const Icon = ICONS[section.icon];
            return (
              <section key={section.icon} aria-labelledby={`awareness-${section.icon}`} className="rounded-3xl border border-line bg-surface p-5 sm:p-7">
                <h2 id={`awareness-${section.icon}`} className="flex items-center gap-3 font-display text-xl font-bold text-ink">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-tint text-brand" aria-hidden="true">
                    <Icon className="h-5 w-5" />
                  </span>
                  {en ? section.titleEn : section.titleBn}
                </h2>
                <p className="mt-3 max-w-3xl leading-7 text-ink-2">{en ? section.introEn : section.introBn}</p>
                <ul className="mt-4 grid gap-3 md:grid-cols-2">
                  {section.points.map((point) => (
                    <li key={point.bn} className="rounded-2xl bg-surface-2 px-4 py-3 leading-7 text-ink-2">
                      {pick(point, lang)}
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>

        <section aria-label={tx("Frequently asked questions")} className="mt-10">
          <h2 className="font-display text-xl font-bold text-ink">{tx("Frequently asked questions")}</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-2">
            {tx("More answers about donating, registering and requesting blood are in the FAQ.")}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/faq" className="btn-primary min-h-11">
              {tx("Read the FAQ")}
            </Link>
            <Link href="/guide" className="btn-outline min-h-11">
              {tx("Donation guide and checklist")}
            </Link>
            <Link href="/emergency" className="btn-outline min-h-11">
              {tx("Emergency contacts")}
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
