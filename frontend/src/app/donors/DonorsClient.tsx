"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { BLOOD_GROUPS, DISTRICTS, upazilasOf } from "@/data/constants";
import type { PublicDonor } from "@/lib/types";
import { canViewDonorPhone } from "@/lib/roles";
import DonorCard from "@/components/DonorCard";
import Reveal from "@/components/Reveal";
import {t} from "@/lib/i18n";
import { useLang, useTr } from "@/lib/useLang";

export default function DonorsPage() {
  const { t: tx } = useTr();
  return (
    <Suspense fallback={<div className="container-page py-20 text-center text-zinc-500">{tx("লোড হচ্ছে…")}</div>}>
      <DonorsContent />
    </Suspense>
  );
}

function DonorsContent() {
  const { t: tx } = useTr();
  const supabase = createClient();
  const router = useRouter();
  const params = useSearchParams();
  const lang = useLang();

  const [group, setGroup] = useState(params.get("group") ?? "");
  const [district, setDistrict] = useState(params.get("district") ?? "");
  const [upazila, setUpazila] = useState(params.get("upazila") ?? "");
  const [q, setQ] = useState(params.get("q") ?? "");
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [onlyVerified, setOnlyVerified] = useState(false);

  const [donors, setDonors] = useState<PublicDonor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // রক্তের গ্রুপ অনুযায়ী মোট দাতা (পাবলিক কাউন্ট)
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [totalDonors, setTotalDonors] = useState(0);

  // ভিউয়ার অনুমোদিত কিনা (ফোন নম্বর দেখার অনুমতি)
  const [viewerRole, setViewerRole] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await supabase.rpc("get_blood_group_counts");
        if (!cancelled && Array.isArray(data)) {
          const map: Record<string, number> = {};
          let total = 0;
          for (const row of data as { blood_group: string; donor_count: number | string }[]) {
            const n = Number(row.donor_count) || 0;
            map[row.blood_group] = n;
            total += n;
          }
          setCounts(map);
          setTotalDonors(total);
        }
      } catch {
        /* কাউন্ট না এলেও তালিকা চলবে */
      }
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!cancelled && user) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("role")
            .eq("id", user.id)
            .maybeSingle();
          if (!cancelled) setViewerRole(profile?.role ?? null);
        }
      } catch {
        /* লগইন না থাকলে ভিজিটর */
      }
    })();
    return () => { cancelled = true; };
  }, [supabase]);

  const fetchDonors = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let query = supabase.from("public_donors").select("id, full_name, blood_group, gender, age, district, upazila, photo_url, last_donation_date, is_available, is_verified, approved, created_at").order("is_available", { ascending: false }).order("created_at", { ascending: false });
      if (group) query = query.eq("blood_group", group);
      if (district) query = query.eq("district", district);
      if (upazila) query = query.eq("upazila", upazila);
      if (onlyAvailable) query = query.eq("is_available", true);
      if (onlyVerified) query = query.eq("is_verified", true);
      query = query.eq("approved", true);
      const { data, error } = await query.limit(100);
      if (error) throw error;
      let list = (data as PublicDonor[]) ?? [];
      if (q.trim()) {
        const tq = q.trim().toLowerCase();
        list = list.filter((d) => d.full_name.toLowerCase().includes(tq) || d.upazila.toLowerCase().includes(tq) || d.district.toLowerCase().includes(tq));
      }
      setDonors(list);
    } catch (e: any) {
      setError(e?.message ?? "error");
      setDonors([]);
    } finally {
      setLoading(false);
    }
  }, [supabase, group, district, upazila, onlyAvailable, onlyVerified, q]);

  useEffect(() => {
    fetchDonors();
    const sp = new URLSearchParams();
    if (group) sp.set("group", group);
    if (district) sp.set("district", district);
    if (upazila) sp.set("upazila", upazila);
    if (q) sp.set("q", q);
    const qs = sp.toString();
    router.replace(qs ? `/donors?${qs}` : "/donors");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [group, district, upazila, onlyAvailable, onlyVerified, q]);

  const grouped = useMemo(() => {
    const map = new Map<string, PublicDonor[]>();
    for (const d of donors) { const arr = map.get(d.blood_group) ?? []; arr.push(d); map.set(d.blood_group, arr); }
    return Array.from(map.entries()).sort((a, b) => b[1].length - a[1].length);
  }, [donors]);

  const clearFilters = () => { setGroup(""); setDistrict(""); setUpazila(""); setQ(""); setOnlyAvailable(false); setOnlyVerified(false); };
  const hasFilter = group || district || upazila || q || onlyAvailable || onlyVerified;

  return (
    <div className="container-page py-10">
      <header className="max-w-2xl">
        <span className="eyebrow">{t("donors.group", lang)}</span>
        <h1 className="section-title mt-3">{t("donors.title", lang)}</h1>
        <span className="mt-4 block h-1 w-16 rounded-full bg-gradient-to-r from-brand-600 to-blood-500" />
        <p className="mt-4 text-ink/60">{t("donors.desc", lang)}</p>
      </header>

      {/* রক্তের গ্রুপ অনুযায়ী দাতার সংখ্যা — ক্লিক করলে সেই গ্রুপের তালিকা */}
      {totalDonors > 0 && (
        <div className="mt-8">
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <h2 className="text-sm font-semibold text-ink/70">
              {lang === "en" ? "Donors by blood group" : "রক্তের গ্রুপ অনুযায়ী দাতা"}
            </h2>
            <span className="rounded-full bg-blood-50 px-2.5 py-0.5 text-xs font-semibold text-blood-600">
              {lang === "en" ? "Total" : "সর্বমোট"} {totalDonors.toLocaleString(lang === "en" ? "en-US" : "bn-BD")}{" "}
              {lang === "en" ? "donors" : "জন"}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-3 sm:grid-cols-8">
            {BLOOD_GROUPS.map((g) => {
              const active = group === g;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGroup(active ? "" : g)}
                  className={`card p-3 text-center transition ${
                    active ? "ring-2 ring-blood-500 bg-blood-50" : "hover:-translate-y-0.5 hover:shadow-soft"
                  }`}
                  aria-pressed={active}
                >
                  <div
                    className={`mx-auto flex h-10 w-10 items-center justify-center rounded-full font-display text-sm font-extrabold ${
                      active ? "bg-blood-500 text-white" : "bg-blood-50 text-blood-600"
                    }`}
                  >
                    {g}
                  </div>
                  <div className="mt-2 text-lg font-bold text-ink">
                    {(counts[g] ?? 0).toLocaleString(lang === "en" ? "en-US" : "bn-BD")}
                  </div>
                  <div className="text-[11px] text-ink/50">{lang === "en" ? "donors" : "জন"}</div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="mt-8 card p-5">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="label">{t("donors.group", lang)}</label>
            <select className="input" value={group} onChange={(e) => setGroup(e.target.value)}>
              <option value="">{t("donors.allGroups", lang)}</option>
              {BLOOD_GROUPS.map((g) => (<option key={g} value={g}>{g}</option>))}
            </select>
          </div>
          <div>
            <label className="label">{t("donors.district", lang)}</label>
            <select className="input" value={district} onChange={(e) => { setDistrict(e.target.value); setUpazila(""); }}>
              <option value="">{t("donors.allDistricts", lang)}</option>
              {DISTRICTS.map((d) => (<option key={d} value={d}>{tx(d)}</option>))}
            </select>
          </div>
          <div>
            <label className="label">{t("donors.upazila", lang)}</label>
            <select className="input" value={upazila} onChange={(e) => setUpazila(e.target.value)}>
              <option value="">{t("donors.allUpazilas", lang)}</option>
              {(district ? upazilasOf(district) : []).map((u) => (<option key={u} value={u}>{tx(u)}</option>))}
            </select>
          </div>
          <div>
            <label className="label">{t("donors.search", lang)}</label>
            <input className="input" placeholder={lang === "en" ? "e.g. Rahim, Chhatak" : "যেমন: রহিম, ছাতক"} value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-zinc-700">
              <input type="checkbox" checked={onlyAvailable} onChange={(e) => setOnlyAvailable(e.target.checked)} className="h-4 w-4 rounded border-zinc-300 text-brand-600 focus:ring-brand-500" />
              {t("donors.available", lang)}
            </label>
            <label className="inline-flex items-center gap-2 text-sm font-medium text-zinc-700">
              <input type="checkbox" checked={onlyVerified} onChange={(e) => setOnlyVerified(e.target.checked)} className="h-4 w-4 rounded border-zinc-300 text-brand-600 focus:ring-brand-500" />
              {t("donors.verified", lang)}
            </label>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-zinc-500">{loading ? (lang === "en" ? "Searching..." : "খুঁছি...") : `${donors.length.toLocaleString(lang === "en" ? "en-US" : "bn-BD")} ${lang === "en" ? "found" : "জন পাওয়া গেছে"}`}</span>
            {hasFilter && (<button onClick={clearFilters} className="text-sm font-medium text-brand-600 hover:underline">{t("donors.clearFilters", lang)}</button>)}
          </div>
        </div>
      </div>

      <div className="mt-8">
        {/* গোপনীয়তা নোটিশ — নম্বর শুধু অনুমোদিত সদস্যদের জন্য */}
        {!canViewDonorPhone(viewerRole) && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-brand-100 bg-brand-50/60 p-4">
            <svg className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <rect x="5" y="11" width="14" height="9" rx="2" />
              <path d="M8 11V8a4 4 0 0 1 8 0v3" />
            </svg>
            <p className="text-sm text-ink/70">
              {lang === "en"
                ? "Donor phone numbers are hidden for privacy. Only approved members of the organization can see and call them. Need blood? Post a request instead."
                : "দাতাদের ফোন নম্বর গোপনীয়তার কারণে লুকানো — শুধু সংগঠনের অনুমোদিত সদস্যরাই নম্বর দেখতে ও যোগাযোগ করতে পারেন। রক্তের প্রয়োজন? রক্তের অনুরোধ করুন।"}{" "}
              <Link href="/request-blood" className="font-semibold text-brand-600 hover:underline">
                {lang === "en" ? "Request blood →" : "রক্তের অনুরোধ করুন →"}
              </Link>
            </p>
          </div>
        )}
        {error ? (
          <div className="card p-10 text-center">
            <p className="text-3xl">⚠️</p>
            <p className="mt-2 font-medium text-zinc-800">{lang === "en" ? "Failed to load" : "তালিকা আনা যায়নি"}</p>
            <p className="mt-1 text-sm text-zinc-500">{error}</p>
          </div>
        ) : loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (<div key={i} className="card h-56 animate-pulse p-5" />))}
          </div>
        ) : donors.length === 0 ? (
          <div className="card p-12 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-2xl">🩸</div>
            <p className="font-medium text-zinc-800">{hasFilter ? (lang === "en" ? "No donors match these filters" : "এই ফিল্টারে কোনো দাতা নেই") : (lang === "en" ? "No donors yet" : "এখনো কেউ নিবন্ধন করেননি")}</p>
          </div>
        ) : (
          <div className="space-y-12">
            {grouped.map(([g, list]) => (
              <section key={g}>
                <div className="mb-4 flex items-center gap-3">
                  <h2 className="text-lg font-bold text-zinc-900">{lang === "en" ? "Group" : "গ্রুপ"} {g}</h2>
                  <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-600">{list.length.toLocaleString("bn-BD")} {lang === "en" ? "donors" : "জন"}</span>
                </div>
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {list.map((d, i) => (<Reveal key={d.id} delay={(i % 3) * 80}><DonorCard donor={d} lang={lang} canContact={canViewDonorPhone(viewerRole)} /></Reveal>))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
