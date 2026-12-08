"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  LockKeyhole,
  RotateCw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { BLOOD_GROUPS, DISTRICTS, upazilasOf } from "@/data/constants";
import type { PublicDonor } from "@/lib/types";
import { canViewDonorPhone } from "@/lib/roles";
import DonorCard from "@/components/DonorCard";
import Reveal from "@/components/Reveal";
import { t } from "@/lib/i18n";
import { useLang, useTr } from "@/lib/useLang";

const PAGE_SIZE = 24;
const PUBLIC_DONOR_FIELDS = "id, full_name, blood_group, district, upazila";

function safeSearchTerm(value: string) {
  return value
    .replace(/[^\u0980-\u09FFA-Za-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

function bloodGroupHeadingId(group: string) {
  return `donor-group-${group.replace(/[+-]/g, (sign) => (sign === "+" ? "plus" : "minus"))}`;
}

export default function DonorsPage() {
  const { t: tx } = useTr();
  return (
    <Suspense
      fallback={
        <div
          className="container-page py-20 text-center text-ink-2"
          role="status"
        >
          {tx("লোড হচ্ছে…")}
        </div>
      }
    >
      <DonorsContent />
    </Suspense>
  );
}

function DonorsContent() {
  const { t: tx } = useTr();
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  const params = useSearchParams();
  const lang = useLang();
  const locale = lang === "en" ? "en-US" : "bn-BD";

  const [group, setGroup] = useState(() => params.get("group") ?? "");
  const [district, setDistrict] = useState(() => params.get("district") ?? "");
  const [upazila, setUpazila] = useState(() => params.get("upazila") ?? "");
  const [searchInput, setSearchInput] = useState(() =>
    (params.get("q") ?? "").slice(0, 80),
  );
  const [q, setQ] = useState(() => (params.get("q") ?? "").slice(0, 80));
  const [page, setPage] = useState(() => {
    const requested = Number.parseInt(params.get("page") ?? "1", 10);
    return Number.isFinite(requested)
      ? Math.min(10000, Math.max(1, requested))
      : 1;
  });

  const [donors, setDonors] = useState<PublicDonor[]>([]);
  const [resultCount, setResultCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  // Public aggregate counts only; donor query below reads the privacy-safe view.
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [totalDonors, setTotalDonors] = useState(0);

  // Phone access stays governed by the existing role + scoped permission checks.
  const [canContact, setCanContact] = useState(false);
  const [permissionResolved, setPermissionResolved] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const loadCounts = async () => {
      try {
        const { data } = await supabase.rpc("get_blood_group_counts");
        if (!cancelled && Array.isArray(data)) {
          const map: Record<string, number> = {};
          let total = 0;
          for (const row of data as {
            blood_group: string;
            donor_count: number | string;
          }[]) {
            const count = Number(row.donor_count) || 0;
            map[row.blood_group] = count;
            total += count;
          }
          setCounts(map);
          setTotalDonors(total);
        }
      } catch {
        // The search still works if aggregate counts cannot be loaded.
      }
    };
    void loadCounts();
    return () => {
      cancelled = true;
    };
  }, [supabase]);

  useEffect(() => {
    let cancelled = false;
    const loadPermission = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) {
          if (!cancelled) setCanContact(false);
          return;
        }

        const { data: profile } = await supabase
          .from("profiles")
          .select("role, org_id")
          .eq("id", user.id)
          .maybeSingle();
        let allowed = canViewDonorPhone(profile?.role ?? null);
        if (!allowed) {
          const { data: permission } = await supabase.rpc("has_permission", {
            p_permission_key: "donor.contact.read",
            p_org_id: profile?.org_id ?? null,
          });
          allowed = permission === true;
        }
        if (!cancelled) setCanContact(allowed);
      } catch {
        if (!cancelled) setCanContact(false);
      } finally {
        if (!cancelled) setPermissionResolved(true);
      }
    };
    void loadPermission();
    return () => {
      cancelled = true;
    };
  }, [supabase]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = searchInput.trim();
      if (next !== q) {
        setQ(next);
        setPage(1);
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput, q]);

  const fetchDonors = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      let query = supabase
        .from("public_donors")
        .select(PUBLIC_DONOR_FIELDS, { count: "exact" })
        .order("full_name", { ascending: true });
      if (group) query = query.eq("blood_group", group);
      if (district) query = query.eq("district", district);
      if (upazila) query = query.eq("upazila", upazila);

      const search = safeSearchTerm(q);
      if (search) {
        query = query.or(
          `full_name.ilike.%${search}%,district.ilike.%${search}%,upazila.ilike.%${search}%`,
        );
      }

      const start = (page - 1) * PAGE_SIZE;
      const {
        data,
        error: queryError,
        count,
      } = await query.range(start, start + PAGE_SIZE - 1);
      if (queryError) throw queryError;
      const list = (data as PublicDonor[] | null) ?? [];
      setDonors(list);
      setResultCount(count ?? list.length);
    } catch {
      // Never expose backend error details in the public UI.
      setError(true);
      setDonors([]);
      setResultCount(0);
    } finally {
      setLoading(false);
    }
  }, [supabase, group, district, upazila, q, page]);

  useEffect(() => {
    void fetchDonors();
    const searchParams = new URLSearchParams();
    if (group) searchParams.set("group", group);
    if (district) searchParams.set("district", district);
    if (upazila) searchParams.set("upazila", upazila);
    if (q) searchParams.set("q", q);
    if (page > 1) searchParams.set("page", String(page));
    const queryString = searchParams.toString();
    router.replace(queryString ? `/donors?${queryString}` : "/donors", {
      scroll: false,
    });
  }, [fetchDonors, group, district, upazila, q, page, router]);

  const grouped = useMemo(() => {
    const map = new Map<string, PublicDonor[]>();
    for (const donor of donors) {
      const list = map.get(donor.blood_group) ?? [];
      list.push(donor);
      map.set(donor.blood_group, list);
    }
    return Array.from(map.entries()).sort((a, b) => b[1].length - a[1].length);
  }, [donors]);

  const hasFilter = Boolean(group || district || upazila || searchInput.trim());
  const pageCount = Math.max(1, Math.ceil(resultCount / PAGE_SIZE));

  useEffect(() => {
    if (!loading && page > pageCount) setPage(pageCount);
  }, [loading, page, pageCount]);

  const clearFilters = () => {
    setGroup("");
    setDistrict("");
    setUpazila("");
    setSearchInput("");
    setQ("");
    setPage(1);
  };

  return (
    <div className="container-page py-8 sm:py-12">
      <header className="max-w-3xl">
        <span className="eyebrow">{t("donors.group", lang)}</span>
        <h1 className="page-title mt-3">{t("donors.title", lang)}</h1>
        <p className="mt-3 max-w-2xl text-base leading-7 text-ink-2">
          {t("donors.desc", lang)}
        </p>
      </header>

      {totalDonors > 0 && (
        <section className="mt-7" aria-labelledby="donor-groups-heading">
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <h2
              id="donor-groups-heading"
              className="text-sm font-bold text-ink"
            >
              {lang === "en" ? "Choose a blood group" : "রক্তের গ্রুপ বেছে নিন"}
            </h2>
            <span className="rounded-full bg-tint px-3 py-1 text-xs font-semibold text-brand-700">
              {lang === "en" ? "All groups" : "সব গ্রুপ"}:{" "}
              {totalDonors.toLocaleString(locale)}{" "}
              {lang === "en" ? "donors" : "জন"}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-8 sm:gap-3">
            {BLOOD_GROUPS.map((bloodGroup) => {
              const active = group === bloodGroup;
              return (
                <button
                  key={bloodGroup}
                  type="button"
                  onClick={() => {
                    setGroup(active ? "" : bloodGroup);
                    setPage(1);
                  }}
                  className={`focus-ring border border-line bg-surface shadow-xs flex min-h-[5.5rem] flex-col items-center justify-center rounded-2xl p-2 text-center transition-colors hover:border-brand-300 hover:bg-tint sm:min-h-24 sm:p-3 ${active ? "border-blood-300 bg-blood-50 ring-2 ring-blood-400 " : ""}`}
                  aria-pressed={active}
                  aria-label={
                    lang === "en"
                      ? `Filter ${bloodGroup} donors`
                      : `${bloodGroup} দাতা দিয়ে ফিল্টার করুন`
                  }
                >
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-xl text-sm font-extrabold ${active ? "bg-blood-600 text-white" : "bg-blood-50 text-blood-700 "}`}
                  >
                    {bloodGroup}
                  </span>
                  <span className="mt-1 text-xs font-bold text-ink-2">
                    {(counts[bloodGroup] ?? 0).toLocaleString(locale)}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <section
        className="border border-line bg-surface shadow-xs mt-7 rounded-3xl p-4 shadow-sm sm:p-6"
        aria-label={lang === "en" ? "Filter donors" : "রক্তদাতা ফিল্টার"}
      >
        <div className="mb-4 flex items-center gap-2 text-sm font-bold text-ink">
          <SlidersHorizontal
            className="h-4 w-4 text-brand-600"
            aria-hidden="true"
          />
          {lang === "en" ? "Refine your search" : "খোঁজ আরও নির্দিষ্ট করুন"}
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div>
            <label htmlFor="donor-group-filter" className="label">
              {t("donors.group", lang)}
            </label>
            <select
              id="donor-group-filter"
              className="input min-h-12"
              value={group}
              onChange={(event) => {
                setGroup(event.target.value);
                setPage(1);
              }}
            >
              <option value="">{t("donors.allGroups", lang)}</option>
              {BLOOD_GROUPS.map((bloodGroup) => (
                <option key={bloodGroup} value={bloodGroup}>
                  {bloodGroup}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="donor-district-filter" className="label">
              {t("donors.district", lang)}
            </label>
            <select
              id="donor-district-filter"
              className="input min-h-12"
              value={district}
              onChange={(event) => {
                setDistrict(event.target.value);
                setUpazila("");
                setPage(1);
              }}
            >
              <option value="">{t("donors.allDistricts", lang)}</option>
              {DISTRICTS.map((item) => (
                <option key={item} value={item}>
                  {tx(item)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="donor-upazila-filter" className="label">
              {t("donors.upazila", lang)}
            </label>
            <select
              id="donor-upazila-filter"
              className="input min-h-12"
              value={upazila}
              onChange={(event) => {
                setUpazila(event.target.value);
                setPage(1);
              }}
            >
              <option value="">{t("donors.allUpazilas", lang)}</option>
              {(district ? upazilasOf(district) : []).map((item) => (
                <option key={item} value={item}>
                  {tx(item)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="donor-search" className="label">
              {t("donors.search", lang)}
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3"
                aria-hidden="true"
              />
              <input
                id="donor-search"
                type="search"
                maxLength={80}
                className="input min-h-12 pl-10"
                placeholder={
                  lang === "en" ? "Name or area" : "নাম বা এলাকা লিখুন"
                }
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <p
            className="text-sm text-ink-2"
            aria-live="polite"
            aria-atomic="true"
          >
            {loading
              ? lang === "en"
                ? "Searching donors…"
                : "রক্তদাতা খোঁজা হচ্ছে…"
              : lang === "en"
                ? `${resultCount.toLocaleString(locale)} donor${resultCount === 1 ? "" : "s"} found`
                : `${resultCount.toLocaleString(locale)} জন দাতা পাওয়া গেছে`}
          </p>
          {hasFilter && (
            <button
              type="button"
              onClick={clearFilters}
              className="focus-ring inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-brand-700 hover:bg-tint"
            >
              {t("donors.clearFilters", lang)}
            </button>
          )}
        </div>
      </section>

      {permissionResolved && !canContact && (
        <aside
          className="mt-5 flex items-start gap-3 rounded-2xl border border-brand-100 bg-tint/70 p-4"
          aria-label={lang === "en" ? "Donor privacy" : "দাতার গোপনীয়তা"}
        >
          <LockKeyhole
            className="mt-0.5 h-5 w-5 shrink-0 text-brand-700"
            aria-hidden="true"
          />
          <p className="text-sm leading-6 text-ink-2">
            {lang === "en"
              ? "Donor phone numbers are protected. Only people with the required organization permission can access contact details."
              : "দাতাদের ফোন নম্বর সুরক্ষিত। প্রয়োজনীয় সংগঠন-অনুমতি থাকলেই যোগাযোগের তথ্য দেখা যায়।"}{" "}
            <Link
              href="/request-blood"
              className="font-bold text-brand-700 underline underline-offset-2"
            >
              {lang === "en"
                ? "Need blood? Post a request."
                : "রক্তের প্রয়োজন? অনুরোধ করুন।"}
            </Link>
          </p>
        </aside>
      )}

      <section
        className="mt-7"
        aria-label={lang === "en" ? "Donor search results" : "রক্তদাতার ফলাফল"}
      >
        {error ? (
          <div
            className="border border-line bg-surface shadow-xs rounded-3xl p-8 text-center sm:p-12"
            role="alert"
          >
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blood-50 text-blood-700">
              <AlertCircle className="h-6 w-6" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-lg font-bold text-ink">
              {lang === "en"
                ? "Donors could not be loaded"
                : "রক্তদাতা তালিকা আনা যায়নি"}
            </h2>
            <p className="mt-2 text-sm text-ink-2">
              {lang === "en"
                ? "Please check your connection and try again."
                : "ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।"}
            </p>
            <button
              type="button"
              onClick={() => void fetchDonors()}
              className="btn-primary mt-5 min-h-11"
            >
              <RotateCw className="h-4 w-4" aria-hidden="true" />
              {lang === "en" ? "Try again" : "আবার চেষ্টা করুন"}
            </button>
          </div>
        ) : loading ? (
          <div
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
            role="status"
            aria-label={
              lang === "en"
                ? "Loading donor results"
                : "রক্তদাতার ফলাফল লোড হচ্ছে"
            }
          >
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="border border-line bg-surface shadow-xs h-40 animate-pulse rounded-2xl"
              />
            ))}
          </div>
        ) : donors.length === 0 ? (
          <div className="border border-line bg-surface shadow-xs rounded-3xl p-8 text-center sm:p-12">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-tint text-brand-700">
              <Search className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-lg font-bold text-ink">
              {hasFilter
                ? lang === "en"
                  ? "No donors match these filters"
                  : "এই ফিল্টারে কোনো দাতা পাওয়া যায়নি"
                : lang === "en"
                  ? "No public donor listings yet"
                  : "এখনো কোনো প্রকাশ্য দাতা তালিকাভুক্ত হননি"}
            </h2>
            <p className="mt-2 text-sm text-ink-2">
              {hasFilter
                ? lang === "en"
                  ? "Try changing a blood group or location."
                  : "রক্তের গ্রুপ বা এলাকা বদলে আবার দেখুন।"
                : lang === "en"
                  ? "You can help by joining the donor network."
                  : "রক্তদাতা হিসেবে যুক্ত হয়ে আপনিও সাহায্য করতে পারেন।"}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              {hasFilter && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="btn-outline min-h-11"
                >
                  {t("donors.clearFilters", lang)}
                </button>
              )}
              {!hasFilter && (
                <Link href="/become-donor" className="btn-primary min-h-11">
                  {t("nav.becomeDonor", lang)}
                </Link>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-9">
            {grouped.map(([bloodGroup, list]) => (
              <section
                key={bloodGroup}
                aria-labelledby={bloodGroupHeadingId(bloodGroup)}
              >
                <div className="mb-4 flex items-center gap-3">
                  <h2
                    id={bloodGroupHeadingId(bloodGroup)}
                    className="text-lg font-bold text-ink"
                  >
                    {lang === "en" ? "Group" : "গ্রুপ"} {bloodGroup}
                  </h2>
                  <span className="rounded-full bg-surface-2 px-2.5 py-1 text-xs font-semibold text-ink-2">
                    {list.length.toLocaleString(locale)}{" "}
                    {lang === "en" ? "on this page" : "জন"}
                  </span>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {list.map((donor, index) => (
                    <Reveal key={donor.id} delay={(index % 3) * 60}>
                      <DonorCard
                        donor={donor}
                        lang={lang}
                        canContact={canContact}
                      />
                    </Reveal>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </section>

      {!loading && !error && resultCount > PAGE_SIZE && (
        <nav
          className="mt-8 flex flex-wrap items-center justify-between gap-3"
          aria-label={
            lang === "en" ? "Donor result pages" : "রক্তদাতার ফলাফলের পৃষ্ঠা"
          }
        >
          <button
            type="button"
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            disabled={page <= 1}
            className="btn-outline min-h-11 disabled:pointer-events-none disabled:opacity-50"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            {lang === "en" ? "Previous" : "আগের পৃষ্ঠা"}
          </button>
          <p className="text-sm font-medium text-ink-2" aria-live="polite">
            {lang === "en"
              ? `Page ${page} of ${pageCount}`
              : `পৃষ্ঠা ${page.toLocaleString(locale)} / ${pageCount.toLocaleString(locale)}`}
          </p>
          <button
            type="button"
            onClick={() =>
              setPage((current) => Math.min(pageCount, current + 1))
            }
            disabled={page >= pageCount}
            className="btn-outline min-h-11 disabled:pointer-events-none disabled:opacity-50"
          >
            {lang === "en" ? "Next" : "পরের পৃষ্ঠা"}
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </nav>
      )}
    </div>
  );
}
