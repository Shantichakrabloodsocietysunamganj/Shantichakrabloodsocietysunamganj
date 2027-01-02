"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CalendarPlus, MapPin, Phone, Siren } from "lucide-react";
import { t as tKey, tr } from "@/lib/i18n";
import { useTr } from "@/lib/useLang";
import { getBrowserClient } from "@/lib/supabase/lazy";
import BloodGroupBadge from "@/components/BloodGroupBadge";

type UrgentRequest = {
  id: string;
  blood_group: string;
  units_needed: number | null;
  hospital: string | null;
  upazila: string | null;
  needed_date: string | null;
};

type UpcomingCampaign = {
  id: string;
  title: string;
  venue: string | null;
  starts_at: string | null;
};

const GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];

/**
 * RightRail — ডেস্কটপের ডান রেলের উইজেট (Phase 7 Blueprint §1.3)।
 * সব ডেটা বিদ্যমান public view থেকে; উইজেট read-only সারসংক্ষেপ —
 * প্রতিটি কাজ canonical পেজে যায়। উৎস খালি হলে উইজেট পুরোপুরি
 * লুকিয়ে যায় (placeholder বাক্স নয়)। শুধু ≥1280px-এ দেখায়।
 */
export default function RightRail({ emergencyPhone }: { emergencyPhone: string | null }) {
  const { lang, t } = useTr();
  const ti = (s: string) => tr(s, lang);
  const [requests, setRequests] = useState<UrgentRequest[]>([]);
  const [campaigns, setCampaigns] = useState<UpcomingCampaign[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const supabase = await getBrowserClient();
      const [reqRes, campRes, donorRes] = await Promise.all([
        supabase
          .from("public_blood_requests")
          .select("id,blood_group,units_needed,hospital,upazila,needed_date")
          .in("status", ["pending", "approved"])
          .order("needed_date", { ascending: true })
          .limit(3),
        supabase
          .from("public_blood_campaigns")
          .select("id,title,venue,starts_at")
          .eq("is_live", true)
          .order("starts_at", { ascending: true })
          .limit(2),
        supabase.from("public_donor_directory").select("blood_group"),
      ]);
      if (cancelled) return;
      if (!reqRes.error) setRequests((reqRes.data ?? []) as UrgentRequest[]);
      if (!campRes.error) setCampaigns((campRes.data ?? []) as UpcomingCampaign[]);
      if (!donorRes.error) {
        const tally: Record<string, number> = {};
        for (const row of (donorRes.data ?? []) as { blood_group: string }[]) {
          tally[row.blood_group] = (tally[row.blood_group] ?? 0) + 1;
        }
        setCounts(tally);
      }
      setLoaded(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const fmtDate = (iso: string | null) => {
    if (!iso) return null;
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return null;
    return d.toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", {
      day: "numeric",
      month: "short",
    });
  };

  if (!loaded) {
    return (
      <div className="space-y-4" aria-hidden="true">
        {[0, 1].map((i) => (
          <div
            key={i}
            className="animate-pulse rounded-2xl border border-line bg-surface-2 p-4"
          >
            <div className="h-4 w-24 rounded bg-line" />
            <div className="mt-3 h-4 w-full rounded bg-line" />
            <div className="mt-2 h-4 w-2/3 rounded bg-line" />
          </div>
        ))}
      </div>
    );
  }

  const widget =
    "rounded-2xl border border-line bg-surface p-4 shadow-card";
  const heading =
    "flex items-center justify-between gap-2 text-title-xs font-semibold text-ink";
  const viewAll =
    "inline-flex min-h-11 items-center text-ui-sm font-medium text-brand hover:underline";

  return (
    <div className="space-y-4">
      {requests.length > 0 && (
        <section className={widget}>
          <h2 className={heading}>
            <span className="inline-flex items-center gap-2">
              <Siren className="h-5 w-5 text-blood" aria-hidden="true" />
              {ti("রক্তপ্রার্থী")}
            </span>
            <Link href="/requests" className={viewAll}>
              {t("সব দেখুন")}
            </Link>
          </h2>
          <ul className="mt-2 divide-y divide-line">
            {requests.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/requests/${r.id}`}
                  className="flex min-h-11 items-center gap-3 py-2"
                >
                  <BloodGroupBadge group={r.blood_group} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-ui-sm font-semibold text-ink">
                      {r.units_needed ?? 1} {t("ইউনিট")}
                      {r.upazila ? ` · ${r.upazila}` : ""}
                    </span>
                    <span className="block truncate text-ui-xs text-ink-2">
                      {r.hospital}
                    </span>
                  </span>
                  {fmtDate(r.needed_date) && (
                    <span className="shrink-0 text-ui-xs font-medium text-blood">
                      {fmtDate(r.needed_date)}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {campaigns.length > 0 && (
        <section className={widget}>
          <h2 className={heading}>
            <span className="inline-flex items-center gap-2">
              <CalendarPlus className="h-5 w-5 text-brand" aria-hidden="true" />
              {ti("ক্যাম্পেইন")}
            </span>
            <Link href="/campaigns" className={viewAll}>
              {t("সব দেখুন")}
            </Link>
          </h2>
          <ul className="mt-2 divide-y divide-line">
            {campaigns.map((c) => (
              <li key={c.id}>
                <Link
                  href="/campaigns"
                  className="flex min-h-11 flex-col justify-center py-2"
                >
                  <span className="truncate text-ui-sm font-semibold text-ink">
                    {c.title}
                  </span>
                  <span className="mt-0.5 flex items-center gap-1 truncate text-ui-xs text-ink-2">
                    {fmtDate(c.starts_at)}
                    {c.venue ? (
                      <>
                        <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{c.venue}</span>
                      </>
                    ) : null}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {Object.keys(counts).length > 0 && (
        <section className={widget}>
          <h2 className={heading}>
            {tKey("nav.donors", lang)}
            <Link href="/donors" className={viewAll}>
              {t("সব দেখুন")}
            </Link>
          </h2>
          <ul className="mt-3 grid grid-cols-4 gap-2">
            {GROUPS.map((g) => (
              <li key={g}>
                <Link
                  href="/donors"
                  className="flex min-h-11 flex-col items-center justify-center rounded-xl bg-surface-2 px-1 py-1 text-center transition-colors hover:bg-tint"
                >
                  <span className="font-display text-ui-sm font-bold text-brand">
                    {g}
                  </span>
                  <span className="text-ui-xs text-ink-2">{counts[g] ?? 0}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={widget}>
        <h2 className={heading}>{ti("Emergency numbers")}</h2>
        <div className="mt-2 space-y-1">
          {emergencyPhone && (
            <a
              href={`tel:${emergencyPhone}`}
              className="flex min-h-11 items-center gap-3 rounded-xl px-2 text-ui-base font-semibold text-ink transition-colors hover:bg-surface-2"
            >
              <Phone className="h-5 w-5 shrink-0 text-blood" aria-hidden="true" />
              <span dir="ltr">{emergencyPhone}</span>
            </a>
          )}
          <Link
            href="/emergency"
            className="flex min-h-11 items-center gap-3 rounded-xl px-2 text-ui-base text-ink-2 transition-colors hover:bg-surface-2 hover:text-brand"
          >
            <Siren className="h-5 w-5 shrink-0" aria-hidden="true" />
            {ti("Emergency numbers")}
          </Link>
        </div>
      </section>
    </div>
  );
}
