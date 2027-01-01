import type { Metadata } from "next";
import { CalendarDays, MapPin } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card, CardBody } from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import { getLang } from "@/lib/i18n-server";
import { tr } from "@/lib/i18n";
import { fmtDate } from "@/lib/format";
import { absoluteUrl } from "@/lib/site-url";
import type { PublicMeeting } from "@/lib/org";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  const title =
    lang === "en"
      ? "Meetings & Notices"
      : "সভা ও নোটিশ (Meetings & Notices)";
  return {
    title,
    description:
      "Scheduled meetings and public notices of Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ)।",
    alternates: { canonical: "/meetings" },
    openGraph: {
      title: `${title} | Shantichakra Blood Society Sunamganj`,
      description:
        "Scheduled meetings and public notices of Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ)।",
      url: absoluteUrl("/meetings"),
      type: "website",
    },
  };
}

export default async function MeetingsPage() {
  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  const supabase = await createClient();
  let meetings: PublicMeeting[] = [];
  try {
    const { data } = await supabase.rpc("get_public_meetings");
    if (Array.isArray(data)) meetings = data as PublicMeeting[];
  } catch {
    meetings = [];
  }

  const now = Date.now();
  const upcoming = meetings.filter((m) => new Date(m.starts_at).getTime() >= now);
  const past = meetings
    .filter((m) => new Date(m.starts_at).getTime() < now)
    .sort((a, b) => +new Date(b.starts_at) - +new Date(a.starts_at));

  const renderList = (list: PublicMeeting[]) => (
    <div className="space-y-3">
      {list.map((m) => (
        <Card key={m.id} className="p-5">
          <CardBody>
            <h3 className="font-display text-lg font-bold text-ink">{m.title}</h3>
            <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-2">
              <span className="inline-flex items-center gap-1">
                <CalendarDays className="h-4 w-4 shrink-0" aria-hidden />
                {fmtDate(m.starts_at, lang)}
              </span>
              {m.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-4 w-4 shrink-0" aria-hidden />
                  {m.location}
                </span>
              )}
            </p>
            {m.notice && <p className="mt-2 whitespace-pre-line text-sm text-ink">{m.notice}</p>}
            {m.agenda && (
              <div className="mt-2">
                <p className="text-sm font-semibold text-ink">{tx("এজেন্ডা")}</p>
                <p className="whitespace-pre-line text-sm text-ink-2">{m.agenda}</p>
              </div>
            )}
          </CardBody>
        </Card>
      ))}
    </div>
  );

  return (
    <div className="container-page py-10">
      <Breadcrumbs
        items={[
          { name: tx("হোম"), href: "/" },
          { name: tx("সভা ও নোটিশ"), href: "/meetings" },
        ]}
      />
      <header className="mt-4">
        <h1 className="page-title">{tx("সভা ও নোটিশ")}</h1>
        <p className="mt-2 max-w-2xl text-ink-2">
          {tx("সংগঠনের আসন্ন সভা ও প্রকাশিত নোটিশ এখান থেকে জানুন।")}
        </p>
      </header>

      <section className="mt-8" aria-label={tx("আসন্ন সভা")}>
        <h2 className="font-display text-xl font-bold text-ink">{tx("আসন্ন সভা")}</h2>
        <div className="mt-3">
          {upcoming.length > 0 ? (
            renderList(upcoming)
          ) : (
            <EmptyState
              title={tx("কোনো আসন্ন সভা নেই")}
              description={tx("নতুন সভার নোটিশ প্রকাশ হলেই এখানে দেখা যাবে।")}
            />
          )}
        </div>
      </section>

      {past.length > 0 && (
        <section className="mt-10" aria-label={tx("সাম্প্রতিক সভা")}>
          <h2 className="font-display text-xl font-bold text-ink">{tx("সাম্প্রতিক সভা")}</h2>
          <div className="mt-3">{renderList(past)}</div>
        </section>
      )}
    </div>
  );
}
