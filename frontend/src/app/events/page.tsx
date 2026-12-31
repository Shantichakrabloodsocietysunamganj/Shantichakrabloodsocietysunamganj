import type { Metadata } from "next";
import { CalendarDays } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import SectionHeading from "@/components/ui/SectionHeading";
import Reveal from "@/components/Reveal";
import EmptyState from "@/components/ui/EmptyState";
import EventCard from "@/components/home/EventCard";
import { getLang } from "@/lib/i18n-server";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import { tr } from "@/lib/i18n";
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

export default async function EventsPage() {
  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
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
                <EventCard event={e} lang={lang} />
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
                <EventCard event={e} lang={lang} past />
              </Reveal>
            ))}
          </div>
        </div>
      )}

      {events.length === 0 && (
        <EmptyState
          icon={<CalendarDays className="h-7 w-7" strokeWidth={1.8} />}
          tone="brand"
          title={tx("No events yet")}
          description={tx("New events will appear here.")}
          className="mt-10"
        />
      )}
    </div>
  );
}
