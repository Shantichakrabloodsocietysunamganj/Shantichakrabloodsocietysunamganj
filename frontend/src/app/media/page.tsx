import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import SectionHeading from "@/components/ui/SectionHeading";
import Reveal from "@/components/Reveal";
import { Card, CardBody } from "@/components/ui/Card";
import { SmartImage } from "@/components/ui/SmartImage";
import { getLang } from "@/lib/i18n-server";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import { tr } from "@/lib/i18n";
import { absoluteUrl } from "@/lib/site-url";
import { Newspaper } from "lucide-react";
import { localeOf } from "@/lib/format";

export async function generateMetadata(): Promise<Metadata> {
  // স্ট্যাটিক metadata কুকি পড়তে পারে না — তাই ইংরেজি বেছে নিলেও
  // ব্রাউজার ট্যাব/বুকমার্ক/সার্চে বাংলা শিরোনামই থেকে যেত।
  const lang = await getLang();
  return {
    title: lang === "en" ? "Media Coverage & News" : "মিডিয়া কভারেজ (Media Coverage & News)",
    description:
      "Press coverage and news reports about Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ). সংবাদমাধ্যমে আমাদের স্বেচ্ছাসেবী রক্তদান কার্যক্রম।",
    alternates: { canonical: "/media" },
    openGraph: {
      title:
        lang === "en" ? "Media Coverage & News | Shantichakra Blood Society Sunamganj" : "মিডিয়া কভারেজ (Media Coverage & News) | Shantichakra Blood Society Sunamganj",
      description:
        "Press coverage and news reports about Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ). সংবাদমাধ্যমে আমাদের স্বেচ্ছাসেবী রক্তদান কার্যক্রম।",
      url: absoluteUrl("/media"),
      type: "website",
    },
  };
}

const FALLBACK = [
  {
    title: "শান্তিচক্র ব্লাড সোসাইটির প্রতিষ্ঠাবার্ষিকীতে নতুন কমিটি ঘোষণা",
    source: "Online Sylhet",
    url: "https://onlinesylhet.com/2026/06/27/11-1704/",
    published_date: "2026-06-27",
    category: "online",
  },
  {
    title:
      "Shanti Chakra Blood Society Marks Second Anniversary, Announces New Committee",
    source: "Business Times BD",
    url: "https://www.businesstimes-bd.com/bangladesh/8306",
    published_date: "2026-06-27",
    category: "online",
  },
  {
    title:
      "শান্তিগঞ্জ জেবিবি উচ্চ বিদ্যালয়ে বিনামূল্যে রক্তের গ্রুপ নির্ধারণ কর্মসূচি",
    source: "The Daily Sylheter Shomoy",
    url: "https://dailysylhetersomoy.com/wc-96/",
    published_date: "2025-08-26",
    category: "online",
  },
  {
    title:
      "শান্তিগঞ্জ জেবিবি উচ্চ বিদ্যালয়ে বিনামূল্যে রক্তের গ্রুপ নির্ধারণ কর্মসূচি",
    source: "Sylher Kotha",
    url: "https://sylherkotha.com/2025/08/26/",
    published_date: "2025-08-26",
    category: "online",
  },
];

function fmt(d: string | null, en: boolean) {
  if (!d) return "";
  try {
    return new Date(d).toLocaleDateString(localeOf(en ? "en" : "bn"), {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return d;
  }
}

export default async function MediaPage() {
  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  const en = lang === "en";
  let items: any[] = [];
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("media_coverage")
      .select("*")
      .order("published_date", { ascending: false, nullsFirst: false });
    if (!error && data && data.length) items = data;
    else items = FALLBACK;
  } catch {
    items = FALLBACK;
  }

  return (
    <div className="container-page py-12">
      <Breadcrumbs
        items={[
          { name: tx("হোম"), href: "/" },
          { name: tx("মিডিয়া কভারেজ"), href: "/media" },
        ]}
      />
      <SectionHeading
        as="h1"
        eyebrow={tx("Media")}
        title={tx("Media Coverage")}
        subtitle={tx("Where the press has covered our work.")}
      />
      <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {items.map((m: any, i: number) => (
          <Reveal key={m.id ?? i} delay={i * 80}>
            <a
              href={m.url || absoluteUrl("/media")}
              target="_blank"
              rel="noreferrer"
            >
            <Card variant="interactive" className="flex h-full flex-col overflow-hidden">
              <div className="relative h-40 overflow-hidden bg-gradient-to-br from-brand-100 to-brand-50 dark:from-white/5 dark:to-transparent">
                {m.thumbnail ? (
                  <div className="absolute inset-0 h-full w-full">
                    <SmartImage src={m.thumbnail} alt={tx(m.title)} sizes="(max-width: 640px) 100vw, 33vw" className="h-full w-full object-cover" />
                  </div>
                ) : (
                  <div className="flex h-full items-center justify-center">
                    <Newspaper className="h-10 w-10 text-ink-3" aria-hidden />
                  </div>
                )}
                <span className="absolute left-3 top-3 rounded-full bg-surface px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-brand">
                  {tx(m.source)}
                </span>
              </div>
              <CardBody className="flex flex-1 flex-col p-5">
                <p className="text-xs text-ink-3">
                  {fmt(m.published_date, en)}
                </p>
                <h2 className="mt-1 font-display font-bold leading-snug text-ink">
                  {tx(m.title)}
                </h2>
                {m.summary && (
                  <p className="mt-2 line-clamp-2 text-sm text-ink-3">
                    {tx(m.summary)}
                  </p>
                )}
                <span className="mt-auto pt-3 text-sm font-bold text-brand">
                  {tx("Read article →")}
                </span>
              </CardBody>
            </Card>
            </a>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
