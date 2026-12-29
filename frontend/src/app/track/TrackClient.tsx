"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getBrowserClient } from "@/lib/supabase/lazy";
import BloodGroupBadge from "@/components/BloodGroupBadge";
import { Card } from "@/components/ui/Card";
import { looksLikeRequestId, sanitizePublicSearch } from "@/lib/sos";
import { getOwnedBloodRequests } from "@/lib/requestOwnership";
import { shortDate } from "@/lib/format";
import { maskName } from "@/lib/sanitize";
import type { PublicBloodRequest } from "@/lib/types";
import { useTr } from "@/lib/useLang";
import { dbErrorMessage } from "@/lib/dbError";
import { Radar } from "lucide-react";
import { tr } from "@/lib/i18n";

const PUBLIC_COLS =
  "id, patient_name, blood_group, units_needed, hospital, district, upazila, needed_date, contact_name, message, blood_component, status, created_at";

export default function TrackClient() {
  const { t: tx, lang } = useTr();
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [results, setResults] = useState<PublicBloodRequest[]>([]);
  const [owned, setOwned] = useState<PublicBloodRequest[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const ids = getOwnedBloodRequests().map((o) => o.id);
    if (ids.length === 0) return;
    // ক্লায়েন্ট শুধু দরকারের মুহূর্তে লেজি লোড হয়।
    void (async () => {
      const supabase = await getBrowserClient();
      const { data } = await supabase
        .from("public_blood_requests")
        .select(PUBLIC_COLS)
        .in("id", ids);
      if (data) setOwned(data as PublicBloodRequest[]);
    })();
  }, []);

  const search = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const supabase = await getBrowserClient();
    const raw = sanitizePublicSearch(q);
    if (!raw) return;
    setLoading(true);
    setSearched(true);
    setError(null);
    try {
      let query = supabase
        .from("public_blood_requests")
        .select(PUBLIC_COLS)
        .order("created_at", { ascending: false })
        .limit(20);
      if (looksLikeRequestId(raw)) {
        query = query.eq("id", raw);
      } else {
        query = query.or(`patient_name.ilike.%${raw}%,hospital.ilike.%${raw}%`);
      }
      const { data, error: err } = await query;
      if (err) throw err;
      setResults((data as PublicBloodRequest[]) ?? []);
    } catch (err: unknown) {
      setError(dbErrorMessage(err as { code?: string; message?: string }, lang));
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-page py-12">
      <header className="mx-auto max-w-2xl text-center">
        <span className="eyebrow">{tx("অনুরোধ ট্র্যাক করুন")}</span>
        <h1 className="page-title mt-3">
          {tx("Search for a request record")}
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-ink-2">
          {tx("This page shows site-listed status only; details may be outdated, and a completed mark does not confirm blood receipt or patient outcome.")}
        </p>
      </header>

      {/* এই ডিভাইসের অনুরোধ আগে — ব্যবহারকারী নিজের আবেদন খুঁজতে ফর্মে যাবেন না। */}
      {owned.length > 0 && (
        <section className="mx-auto mt-8 max-w-3xl">
          <h2 className="font-display text-lg font-bold text-ink">
            {tx("এই ডিভাইস থেকে করা অনুরোধ")}
          </h2>
          <div className="mt-4 space-y-3">
            {owned.map((r) => (
              <ResultCard key={r.id} r={r} lang={lang} />
            ))}
          </div>
        </section>
      )}

      <form
        onSubmit={search}
        className="mx-auto mt-8 flex max-w-xl flex-col gap-3 sm:flex-row"
      >
        <label className="sr-only" htmlFor="track-q">
          {tx("রোগীর নাম, হাসপাতাল বা অনুরোধ আইডি")}
        </label>
        <input
          id="track-q"
          className="input h-12 flex-1"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={tx("রোগীর নাম, হাসপাতাল বা অনুরোধ আইডি")}
        />
        <button
          type="submit"
          disabled={loading || !q.trim()}
          className="btn-primary h-12 sm:w-36"
        >
          {loading ? tx("খুঁছি…") : tx("খুঁজুন")}
        </button>
      </form>
      <p className="mx-auto mt-2 max-w-xl text-center text-xs text-ink-3">
        {tx("Search by patient name, hospital, or request ID. Phone search is not available here; this does not verify other privacy filters.")}
      </p>

      <section className="mx-auto mt-10 max-w-3xl">
        {error && (
          <p className="card p-6 text-center text-sm text-blood">{error}</p>
        )}
        {searched && !loading && results.length === 0 && !error && (
          <Card className="p-10 text-center">
            <Radar className="mx-auto mb-3 h-10 w-10 text-ink-3" aria-hidden />
            <p className="mt-3 font-semibold text-ink">
              {tx("No matching request record was found")}
            </p>
            <p className="mt-2 text-sm text-ink-2">
              {tx("Search results may be incomplete or delayed; no match does not mean no one needs blood. For urgent needs, contact a hospital or blood bank.")}
            </p>
            <Link href="/request-blood" className="btn-primary mt-4">
              {tx("নতুন অনুরোধ পোস্ট করুন")}
            </Link>
          </Card>
        )}
        {results.length > 0 && (
          <>
            <p className="mb-3 text-sm text-ink-3">
              {results.length} {tx("টি মিলেছে")}
            </p>
            <div className="space-y-3">
              {results.map((r) => (
                <ResultCard key={r.id} r={r} lang={lang} />
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}

function ResultCard({ r, lang }: { r: PublicBloodRequest; lang: "bn" | "en" }) {
  const live = r.status === "pending" || r.status === "approved";
  const label =
    r.status === "completed"
      ? lang === "en"
        ? "Marked completed"
        : "সম্পন্ন হিসেবে চিহ্নিত"
      : r.status === "cancelled"
        ? lang === "en"
          ? "Marked cancelled"
          : "বাতিল হিসেবে চিহ্নিত"
        : lang === "en"
          ? "Marked active"
          : "সক্রিয় হিসেবে চিহ্নিত";
  const tone = live
    ? "bg-brand-500"
    : r.status === "completed"
      ? "bg-success-500"
      : "bg-surface-20";

  return (
    <Card
      as={Link}
      href={`/requests/${r.id}`}
      className="flex items-start gap-4 p-4"
    >
      <BloodGroupBadge group={r.blood_group} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-semibold text-ink">{maskName(r.patient_name)}</p>
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-bold text-white ${tone}`}
          >
            {label}
          </span>
        </div>
        <p className="mt-0.5 truncate text-sm text-ink-3">
          {r.units_needed} {tr("ইউনিট", lang)} • {r.hospital} •{" "}
          {r.upazila}
        </p>
        <p className="mt-0.5 text-xs text-ink-3">
          {shortDate(r.needed_date, lang)}
        </p>
      </div>
      <span className="shrink-0 text-sm font-semibold text-brand">
        {tr("দেখুন", lang)} →
      </span>
    </Card>
  );
}
