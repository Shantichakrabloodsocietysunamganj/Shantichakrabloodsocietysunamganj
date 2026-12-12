import type { Metadata } from "next";
import Link from "next/link";
import {
  Briefcase,
  Code,
  Droplets,
  Globe,
  GraduationCap,
  Images,
  MapPin,
  Newspaper,
  Star,
  Target,
} from "lucide-react";
import SectionHeading from "@/components/ui/SectionHeading";
import Icon from "@/components/ui/Icon";
import Reveal from "@/components/Reveal";
import { createClient } from "@/lib/supabase/server";
import { site } from "@/data/site";
import { getLang } from "@/lib/i18n-server";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import LocalBusinessJsonLd from "@/components/seo/LocalBusinessJsonLd";
import { t, tr, type Lang } from "@/lib/i18n";
import { absoluteUrl } from "@/lib/site-url";
import DeveloperSection from "@/components/about/DeveloperSection";

export async function generateMetadata(): Promise<Metadata> {
  // স্ট্যাটিক metadata কুকি পড়তে পারে না — তাই ইংরেজি বেছে নিলেও
  // ব্রাউজার ট্যাব/বুকমার্ক/সার্চে বাংলা শিরোনামই থেকে যেত।
  const lang = await getLang();
  return {
    title: lang === "en" ? "About Us" : "আমাদের সম্পর্কে (About Us)",
    description:
      "Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ) is a voluntary blood donation organization in Bangladesh. শান্তিচক্র ব্লাড সোসাইটির প্রতিষ্ঠা, উদ্দেশ্য ও স্বেচ্ছাসেবী রক্তসেবা কার্যক্রম সম্পর্কে জানুন।",
    alternates: { canonical: "/about" },
    openGraph: {
      title: lang === "en" ? "About Us | Shantichakra Blood Society Sunamganj" : "আমাদের সম্পর্কে (About Us) | Shantichakra Blood Society Sunamganj",
      description:
        "Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ) is a voluntary blood donation organization in Bangladesh. শান্তিচক্র ব্লাড সোসাইটির প্রতিষ্ঠা, উদ্দেশ্য ও স্বেচ্ছাসেবী রক্তসেবা কার্যক্রম সম্পর্কে জানুন।",
      url: absoluteUrl("/about"),
      type: "website",
    },
  };
}

type Member = {
  id: string;
  name: string;
  role: string;
  photo_url: string | null;
};

async function getCommittee() {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("committee_members")
      .select("id, name, role, photo_url, category")
      .order("order", { ascending: true });
    if (error || !data)
      return { ok: false, list: [] as (Member & { category: string })[] };
    return { ok: true, list: data as (Member & { category: string })[] };
  } catch {
    return { ok: false, list: [] as (Member & { category: string })[] };
  }
}

export default async function AboutPage() {
  const { ok, list } = await getCommittee();
  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  const founders = ok
    ? list.filter((m) => m.category === "founder")
    : site.founders.map((f) => ({
        ...f,
        id: f.name,
        photo_url: (f as any).photo_url ?? null,
      }));
  const advisors = ok ? list.filter((m) => m.category === "advisor") : [];
  const members = ok
    ? list.filter((m) => m.category === "member")
    : site.volunteers.map((v) => ({ ...v, id: v.name, photo_url: null }));

  return (
    <div>
      <Breadcrumbs
        items={[
          { name: tx("হোম"), href: "/" },
          { name: tx("আমাদের সম্পর্কে"), href: "/about" },
        ]}
      />
      <LocalBusinessJsonLd />
      <section className="relative overflow-hidden bg-gradient-to-b from-brand-50/70 to-white py-16 dark:from-slate-950 dark:to-slate-900">
        <div className="pointer-events-none absolute -top-24 right-0 h-64 w-64 rounded-full bg-blood-200 dark:bg-blood-950/40 blur-3xl" />
        <div className="container-page relative max-w-3xl text-center">
          <span className="eyebrow">{t("about.eyebrow", lang)}</span>
          <h1 className="page-title mt-4">{tx(site.name)}</h1>
          <p className="mt-2 font-display text-sm font-semibold tracking-wide text-brand sm:text-base">
            Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি
            সুনামগঞ্জ)
          </p>
          <p className="mx-auto mt-4 max-w-2xl text-base font-medium leading-relaxed text-ink sm:text-lg">
            Shantichakra Blood Society Sunamganj is a community-focused blood
            donation organization working to connect blood donors with people
            who need blood support in Sunamganj and surrounding areas.
          </p>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-ink-2">
            {tx(site.mission)}
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href="/become-donor" className="btn-primary">
              {t("about.join", lang)}
            </Link>
            <Link href="/donors" className="btn-outline">
              {t("hero.findDonors", lang)}
            </Link>
          </div>
        </div>
      </section>

      <section className="container-page py-16">
        <div className="grid gap-6 md:grid-cols-2">
          <Reveal>
            <div className="card h-full p-8">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-tint text-brand">
                <Target className="h-6 w-6" strokeWidth={1.8} />
              </div>
              <h2 className="mt-4 text-xl font-bold text-ink">
                {t("about.mission", lang)}
              </h2>
              <p className="mt-2 leading-relaxed text-ink-2">
                {tx(site.mission)}
              </p>
            </div>
          </Reveal>
          <Reveal delay={120}>
            <div className="card h-full p-8">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                <Star className="h-6 w-6" strokeWidth={1.8} />
              </div>
              <h2 className="mt-4 text-xl font-bold text-ink">
                {t("about.vision", lang)}
              </h2>
              <p className="mt-2 leading-relaxed text-ink-2">
                {tx(site.vision)}
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="bg-surface-2 py-16">
        <div className="container-page">
          <Reveal>
            <SectionHeading
              eyebrow={t("about.values.eyebrow", lang)}
              title={t("about.values.title", lang)}
            />
          </Reveal>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {VALUES.map((v, i) => (
              <Reveal key={v.title} delay={i * 80}>
                <div className="card h-full p-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-tint text-brand">
                    <Icon name={v.icon} className="h-6 w-6" strokeWidth={1.8} />
                  </div>
                  <h3 className="mt-3 font-semibold text-ink">{tx(v.title)}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-2">
                    {tx(v.desc)}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-16">
        <Reveal>
          <SectionHeading
            eyebrow={t("about.team.eyebrow", lang)}
            title={t("about.team.title", lang)}
            subtitle={t("about.team.sub", lang)}
          />
        </Reveal>
        {founders.length > 0 && (
          <PeopleGroup
            lang={lang}
            title={t("about.founders", lang)}
            people={founders}
          />
        )}
        {advisors.length > 0 && (
          <PeopleGroup
            lang={lang}
            title={t("about.advisors", lang)}
            people={advisors}
          />
        )}
        {members.length > 0 && (
          <PeopleGroup
            lang={lang}
            title={t("about.committee", lang)}
            people={members}
          />
        )}
      </section>

      {/* খবরে আমরা / In the News */}
      <section className="bg-surface-2 py-16">
        <div className="container-page">
          <Reveal>
            <SectionHeading
              eyebrow={tx("গণমাধ্যমে")}
              title={
                tx("খবরে শান্তিচক্র")
              }
              subtitle={
                lang === "en"
                  ? "Where the press has covered our work."
                  : "বিভিন্ন গণমাধ্যমে আমাদের কার্যক্রমের প্রতিবেদন।"
              }
            />
          </Reveal>
          <div className="mx-auto mt-10 grid max-w-4xl gap-4 sm:grid-cols-2">
            {PRESS.map((p, i) => (
              <Reveal key={p.url} delay={i * 80}>
                <a
                  href={p.url}
                  target="_blank"
                  rel="noreferrer"
                  className="card-hover flex h-full flex-col gap-2 p-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-tint px-2.5 py-1 text-xs font-bold text-brand">
                      <Newspaper className="h-3.5 w-3.5" /> {p.source}
                    </span>
                    <span className="text-xs text-ink-3">{tx(p.date)}</span>
                  </div>
                  <p className="font-display text-sm font-bold leading-snug text-ink">
                    {tx(p.title)}
                  </p>
                  <span className="mt-auto text-xs font-semibold text-brand">
                    {tx("পড়ুন →")}
                  </span>
                </a>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Developer Section — https://www.rahatahmed.site/en */}
      <DeveloperSection lang={lang} />

      <section className="container-page pb-20">
        <div className="rounded-2xl bg-brand-600 px-8 py-12 text-center text-white">
          <h2 className="text-2xl font-bold">{t("about.ctaTitle", lang)}</h2>
          <p className="mx-auto mt-3 max-w-xl text-brand-50">
            {t("about.ctaSub", lang)}
          </p>
          <Link
            href="/become-donor"
            className="mt-6 inline-flex btn bg-surface text-brand hover:bg-tint"
          >
            {t("nav.becomeDonor", lang)}
          </Link>
        </div>
      </section>
    </div>
  );
}

function PeopleGroup({
  title,
  people,
  lang,
}: {
  title: string;
  people: {
    id: string;
    name: string;
    role: string;
    photo_url: string | null;
  }[];
  lang: Lang;
}) {
  const tx = (v: string) => tr(v, lang);
  return (
    <div className="mt-12">
      <h3 className="mb-5 text-center text-lg font-bold text-ink">{title}</h3>
      <div className="mx-auto grid max-w-4xl gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {people.map((p, i) => (
          <Reveal key={p.id} delay={i * 80}>
            <div className="card-hover flex items-center gap-4 p-5">
              {p.photo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={p.photo_url}
                  alt={tx(p.name)}
                  className="h-14 w-14 rounded-2xl object-cover"
                />
              ) : (
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-tint text-xl font-bold text-brand">
                  {tx(p.name ?? "?").charAt(0)}
                </span>
              )}
              <div>
                <h4 className="font-semibold text-ink">{tx(p.name)}</h4>
                <p className="text-sm text-brand">{tx(p.role)}</p>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </div>
  );
}

const VALUES = [
  {
    icon: "handshake",
    title: "মানবিকতা",
    desc: "ধর্ম, বর্ণ বা পেশা ভেদে নয় — প্রতিটি জীবনের পাশে দাঁড়াই।",
  },
  {
    icon: "zap",
    title: "দায়িত্বশীলতা",
    desc: "দাতা বা সাড়া নিশ্চিত নয়—এই সীমাবদ্ধতা স্পষ্ট করে জানাই।",
  },
  {
    icon: "lock",
    title: "গোপনীয়তা-সচেতনতা",
    desc: "প্রকাশ্য দাতা তালিকায় ফোন নম্বর না দেখানোর নকশা রয়েছে; সব বাস্তব যোগাযোগ-প্রবাহ যাচাই করা হয়নি।",
  },
  {
    icon: "gem",
    title: "স্বেচ্ছাসেবা",
    desc: "সাইটে সমন্বয়সেবাকে স্বেচ্ছামূলক বলা হয়েছে; আর্থিক সহযোগিতা আলাদা প্রক্রিয়া।",
  },
  {
    icon: "map-pin",
    title: "স্থানীয়তা",
    desc: "সিলেট বিভাগের মানুষের জন্য, সিলেটের মানুষের দ্বারা।",
  },
  {
    icon: "refresh-cw",
    title: "জরুরি সমন্বয়",
    desc: "জরুরি অনুরোধে সমন্বয়ের চেষ্টা করি; সহায়তা ও সাড়া পরিস্থিতি অনুযায়ী ভিন্ন হতে পারে।",
  },
];

// গণমাধ্যমে প্রকাশিত প্রতিবেদন (verified)
const PRESS = [
  {
    source: "Online Sylhet",
    date: "২৭ জুন ২০২৬",
    title: "শান্তিচক্র ব্লাড সোসাইটির প্রতিষ্ঠাবার্ষিকীতে নতুন কমিটি ঘোষণা",
    url: "https://onlinesylhet.com/2026/06/27/11-1704/",
  },
  {
    source: "Business Times BD",
    date: "27 Jun 2026",
    title:
      "Shanti Chakra Blood Society Marks Second Anniversary, Announces New Committee",
    url: "https://www.businesstimes-bd.com/bangladesh/8306",
  },
  {
    source: "The Daily Sylheter Shomoy",
    date: "২৬ আগস্ট ২০২৫",
    title:
      "শান্তিগঞ্জ জেবিবি উচ্চ বিদ্যালয়ে বিনামূল্যে রক্তের গ্রুপ নির্ধারণ কর্মসূচি",
    url: "https://dailysylhetersomoy.com/wc-96/",
  },
  {
    source: "Sylher Kotha",
    date: "২৬ আগস্ট ২০২৫",
    title:
      "শান্তিগঞ্জ জেবিবি উচ্চ বিদ্যালয়ে বিনামূল্যে রক্তের গ্রুপ নির্ধারণ কর্মসূচি",
    url: "https://sylherkotha.com/2025/08/26/%E0%A6%B6%E0%A6%BE%E0%A6%A8%E0%A7%8D%E0%A6%A4%E0%A6%BF%E0%A6%97%E0%A6%9E%E0%A7%8D%E0%A6%9C-%E0%A6%9C%E0%A7%87%E0%A6%AC%E0%A6%BF%E0%A6%AC%E0%A6%BF-%E0%A6%89%E0%A6%9A%E0%A7%8D%E0%A6%9A-%E0%A6%AC/",
  },
];
