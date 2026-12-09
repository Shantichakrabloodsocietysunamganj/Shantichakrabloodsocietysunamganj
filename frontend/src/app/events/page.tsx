import type { Metadata } from "next";
import { CalendarDays, MapPin } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import SectionHeading from "@/components/ui/SectionHeading";
import Reveal from "@/components/Reveal";
import { getLang } from "@/lib/i18n-server";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import { tr, type Lang } from "@/lib/i18n";
import { fmtDate } from "@/lib/format";
import { absoluteUrl } from "@/lib/site-url";

export async function generateMetadata(): Promise<Metadata> {
  // স্ট্যাটিক metadata কুকি পড়তে পারে না — তাই ইংরেজি বেছে নিলেও
  // ব্রাউজার ট্যাব/বুকমার্ক/সার্চে বাংলা শিরোনামই থেকে যেত।
  const lang = await getLang();
  return {
    title: lang === "en" ? "Events & Camps" : "রক্তদান কর্মসূচি (Events & Camps)",
    description:
      "Blood donation camps, free blood group tests, and awareness programs by Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ).",
    alternates: { canonical: "/events" },
    openGraph: {
      title:
        lang === "en" ? "Events & Camps | Shantichakra Blood Society Sunamganj" : "রক্তদান কর্মসূচি (Events & Camps) | Shantichakra Blood Society Sunamganj",
      description:
        "Blood donation camps, free blood group tests, and awareness programs by Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ).",
      url: absoluteUrl("/events"),
      type: "website",
    },
  };
}

function fmt(d: string, lang: Lang) {
  return fmtDate(d, lang);
}

export default async function EventsPage() {
  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  const en = lang === "en";
  const supabase = await createClient();
  let events: any[] = [];
  try {
    const { data } = await supabase
      .from("events")
      .select("*")
      .order("event_date", { ascending: false });
    events = data ?? [];
  } catch {}

  const upcoming = events
    .filter(
      (e) => new Date(e.event_date) >= new Date(new Date().toDateString()),
    )
    .reverse();
  const past = events.filter(
    (e) => new Date(e.event_date) < new Date(new Date().toDateString()),
  );

  return (
    <div className="container-page py-12">
      <Breadcrumbs
        items={[
          { name: tx("হোম"), href: "/" },
          { name: tx("রক্তদান কর্মসূচি ও ক্যাম্প"), href: "/events" },
        ]}
      />
      <SectionHeading
        as="h1"
        eyebrow={tx("Events")}
        title={tx("Events & Programs")}
        subtitle={tx(
          "Blood donation camps, awareness programs and community events.",
        )}
      />

      {/* Upcoming */}
      {upcoming.length > 0 && (
        <div className="mt-10">
          <h3 className="mb-5 flex items-center gap-2 font-display text-lg font-bold text-ink">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success-400 opacity-70" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-success-500" />
            </span>
            {tx("Upcoming events")}
          </h3>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((e, i) => (
              <Reveal key={e.id} delay={i * 80}>
                <EventCard e={e} lang={lang} />
              </Reveal>
            ))}
          </div>
        </div>
      )}

      {/* Past */}
      {past.length > 0 && (
        <div className="mt-12">
          <h3 className="mb-5 font-display text-lg font-bold text-ink-2">
            {tx("Past Events")}
          </h3>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {past.map((e, i) => (
              <Reveal key={e.id} delay={i * 60}>
                <EventCard e={e} lang={lang} past />
              </Reveal>
            ))}
          </div>
        </div>
      )}

      {events.length === 0 && (
        <div className="card mt-10 p-12 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-tint text-brand">
            <CalendarDays className="h-7 w-7" strokeWidth={1.8} />
          </div>
          <p className="mt-3 font-medium text-ink">{tx("No events yet")}</p>
          <p className="mt-1 text-sm text-ink-2">
            {tx("New events will appear here.")}
          </p>
        </div>
      )}
    </div>
  );
}

function EventCard({ e, lang, past }: { e: any; lang: Lang; past?: boolean }) {
  const en = lang === "en";
  return (
    <div className={`card-hover overflow-hidden ${past ? "opacity-75" : ""}`}>
      {e.cover_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={e.cover_url}
          alt={e.title}
          className="h-40 w-full object-cover"
          loading="lazy"
        />
      )}
      <div className="p-5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-tint px-2.5 py-1 text-xs font-semibold text-brand">
          <CalendarDays className="h-3.5 w-3.5" /> {fmt(e.event_date, lang)}
        </span>
        <h3 className="mt-3 font-display text-lg font-bold text-ink">
          {e.title}
        </h3>
        {e.location && (
          <p className="mt-1 flex items-center gap-1 text-sm text-ink-3">
            <MapPin className="h-3.5 w-3.5" /> {e.location}
          </p>
        )}
        {e.description && (
          <p className="mt-2 line-clamp-2 text-sm text-ink-2">
            {e.description}
          </p>
        )}
      </div>
    </div>
  );
}
