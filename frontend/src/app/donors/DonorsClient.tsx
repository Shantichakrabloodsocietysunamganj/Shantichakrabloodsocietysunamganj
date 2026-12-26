"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  AlertCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  LockKeyhole,
  RotateCw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { BLOOD_COMPATIBILITY, BLOOD_GROUPS, DISTRICTS, upazilasOf } from "@/data/constants";
import type { PublicDonor } from "@/lib/types";
import DonorResults, { bloodGroupHeadingId } from "./DonorResults";
import BloodGroupOverview from "@/components/donors/BloodGroupOverview";
import { emptyOverview, toOverview, totalOf, type OverviewMap } from "@/components/donors/BloodGroupOverview";
import Reveal from "@/components/Reveal";
import { t } from "@/lib/i18n";
import { useLang, useTr } from "@/lib/useLang";
import { numLocaleOf } from "@/lib/format";
import DonorPhoneRequestDialog from "@/components/donors/DonorPhoneRequestDialog";

import SavedDirectoryFilter from "@/components/donors/SavedDirectoryFilter";

const PAGE_SIZE = 24;
const PUBLIC_DONOR_FIELDS = "id, full_name, blood_group, district, upazila";

function safeSearchTerm(value: string) {
  return value
    .replace(/[^\u0980-\u09FFA-Za-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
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
  const searchParamsString = params.toString();
  const requestedDonorId = params.get("request");
  const lang = useLang();
  const locale = numLocaleOf(lang);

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
  const [contactRequestDonor, setContactRequestDonor] = useState<PublicDonor | null>(null);
  // মোবাইলে ফিল্টার বন্ধ থাকে — প্রথম ফল প্রথম পর্দায়; ডেস্কটপে CSS-ই খুলে রাখে।
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [resultCount, setResultCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  // Aggregate counts only; donor rows come from the phone-free directory projection.
  // Production SQL filters and privacy behavior remain subject to migration review.
  const [overview, setOverview] = useState<OverviewMap>(emptyOverview);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewFailed, setOverviewFailed] = useState(false);
  const [availabilityKnown, setAvailabilityKnown] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const loadCounts = async () => {
      try {
        const { data, error } = await supabase.rpc("get_donor_group_overview");
        if (cancelled) return;
        if (error) {
          // Legacy counts contain totals only; do not reuse them as availability or public-consent counts.
          const { data: legacy, error: legacyError } = await supabase.rpc("get_blood_group_counts");
          if (cancelled) return;
          if (legacyError) {
            setOverviewFailed(true);
            setAvailabilityKnown(false);
            return;
          }
          setOverview(
            toOverview(
              ((legacy as { blood_group: string; donor_count: number | string }[] | null) ?? []).map(
                (row) => ({
                  blood_group: row.blood_group,
                  total_count: Number(row.donor_count) || 0,
                }),
              ),
            ),
          );
          setAvailabilityKnown(false);
          setOverviewFailed(false);
          return;
        }
        setOverview(toOverview(data as Parameters<typeof toOverview>[0]));
        setAvailabilityKnown(true);
        setOverviewFailed(false);
      } catch {
        if (!cancelled) {
          setOverviewFailed(true);
          setAvailabilityKnown(false);
        }
      } finally {
        if (!cancelled) setOverviewLoading(false);
      }
    };
    void loadCounts();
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
        .from("public_donor_directory")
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
    if (!requestedDonorId) return;
    let cancelled = false;
    const openRequest = async () => {
      const { data, error: requestError } = await supabase
        .from("public_donor_directory")
        .select(PUBLIC_DONOR_FIELDS)
        .eq("id", requestedDonorId)
        .maybeSingle();
      if (!cancelled && !requestError && data) setContactRequestDonor(data as PublicDonor);
      if (!cancelled) {
        const next = new URLSearchParams(searchParamsString);
        next.delete("request");
        router.replace(next.size ? `/donors?${next.toString()}` : "/donors", { scroll: false });
      }
    };
    void openRequest();
    return () => { cancelled = true; };
  }, [requestedDonorId, searchParamsString, router, supabase]);

  useEffect(() => {
    void fetchDonors();
    const searchParams = new URLSearchParams();
    if (requestedDonorId) searchParams.set("request", requestedDonorId);
    if (group) searchParams.set("group", group);
    if (district) searchParams.set("district", district);
    if (upazila) searchParams.set("upazila", upazila);
    if (q) searchParams.set("q", q);
    if (page > 1) searchParams.set("page", String(page));
    const queryString = searchParams.toString();
    router.replace(queryString ? `/donors?${queryString}` : "/donors", {
      scroll: false,
    });
  }, [fetchDonors, group, district, upazila, q, page, requestedDonorId, router]);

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

  // রোগীর গ্রুপ না মিললে কোন গ্রুপগুলো কাজে লাগতে পারে, আর রক্তের
  // অনুরোধের লিংকে গ্রুপ/এলাকা আগেই বসিয়ে দেওয়া।
  const compatibleGroups = group
    ? (BLOOD_COMPATIBILITY[group]?.canReceiveFrom ?? []).filter((g) => g !== group)
    : [];
  const requestParams = new URLSearchParams();
  if (group) requestParams.set("group", group);
  if (district) requestParams.set("district", district);
  if (upazila) requestParams.set("upazila", upazila);
  const requestQuery = requestParams.toString();
  const requestHref = `/request-blood${requestQuery ? `?${requestQuery}` : ""}`;

  return (
    <div className="container-page py-8 sm:py-12">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-app-hero p-4 sm:p-7"><div className="max-w-2xl">
        <span className="eyebrow">{t("donors.group", lang)}</span>
        <h1 className="page-title mt-3">{t("donors.title", lang)}</h1>
        <p className="mt-3 line-clamp-2 max-w-2xl text-base leading-7 text-ink-2 sm:line-clamp-none">
          {t("donors.desc", lang)}
        </p>
        </div><div className="flex flex-wrap gap-2">
          <a href="#directory-filters" className="btn-primary hidden min-h-11 sm:inline-flex">{lang === "en" ? "Filter by area" : "এলাকা বেছে নিন"}</a>
          <Link href="/request-blood" className="btn-outline min-h-11">{lang === "en" ? "Request blood" : "রক্তের আবেদন"}</Link>
        </div>
      </header>

      <section
        id="directory-filters" className="scroll-mt-28 border border-line bg-surface mt-7 rounded-2xl p-4 shadow-sm sm:p-6"
        aria-label={tx("রক্তদাতা ফিল্টার")}
      >
        <button
          type="button"
          id="directory-filters-toggle"
          className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg text-left text-sm font-bold text-ink sm:hidden"
          aria-expanded={filtersOpen}
          aria-controls="directory-filter-fields"
          onClick={() => setFiltersOpen((open) => !open)}
        >
          <span className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-brand" aria-hidden="true" />
            {group || district || upazila || q
              ? [group, district, upazila].filter(Boolean).join(" · ")
              : tx("গ্রুপ ও এলাকা")}
          </span>
          <ChevronDown
            className={`h-4 w-4 text-ink-3 transition-transform ${filtersOpen ? "rotate-180" : ""}`}
            aria-hidden="true"
          />
        </button>
        <div
          id="directory-filter-fields"
          className={filtersOpen ? "mt-3 block sm:mt-0" : "hidden sm:block"}
        >
        <div className="mb-2 hidden items-center gap-2 text-sm font-bold text-ink sm:mb-4 sm:flex">
          <SlidersHorizontal
            className="h-4 w-4 text-brand"
            aria-hidden="true"
          />
          {tx("খোঁজ আরও নির্দিষ্ট করুন")}
        </div>
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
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
                  tx("নাম বা এলাকা লিখুন")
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
              ? tx("রক্তদাতা খোঁজা হচ্ছে…")
              : error ? (lang === "en" ? "Search unavailable" : "অনুসন্ধান করা যায়নি") : `${resultCount.toLocaleString(locale)} ${tx(
                  resultCount === 1 ? "donor found" : "donors found",
                )}`}
          </p>
          {!loading && !error && resultCount > 0 && <a href="#directory-results" className="btn-outline hidden min-h-11 sm:inline-flex">{lang === "en" ? "See results ↓" : "ফলাফল দেখুন ↓"}</a>}
          {hasFilter && (
            <button
              type="button"
              onClick={clearFilters}
              className="focus-ring inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-brand hover:bg-tint"
            >
              {t("donors.clearFilters", lang)}
            </button>
          )}
        </div>
        </div>
      </section>

      <div id="directory-results" className="scroll-mt-28" tabIndex={-1} />
      <DonorResults
        donors={donors}
        grouped={grouped}
        loading={loading}
        error={error}
        hasFilter={hasFilter}
        lang={lang}
        page={page}
        pageCount={pageCount}
        resultCount={resultCount}
        pageSize={PAGE_SIZE}
        registeredTotal={totalOf(overview).total}
        availableTotal={totalOf(overview).available}
        onRetry={() => void fetchDonors()}
        onRequestContact={setContactRequestDonor}
        onClearFilters={clearFilters}
        onPageChange={setPage}
        compatibleGroups={compatibleGroups}
        requestHref={requestHref}
        onPickGroup={(next) => {
          setGroup(next);
          setPage(1);
        }}
      />
      {/* ফলাফলের পরে সহায়ক সারাংশ — আগে ফল, পরে গ্রুপ-গণনা ও সংরক্ষিত ফিল্টার। */}
      <div className="mt-10">
        <BloodGroupOverview
          overview={overview}
          loading={overviewLoading}
          failed={overviewFailed}
          availabilityKnown={availabilityKnown}
          activeGroup={group}
          onSelectGroup={(next) => {
            setGroup(next);
            setPage(1);
          }}
        />
      </div>
      <SavedDirectoryFilter group={group} district={district} upazila={upazila} />

      <aside
        className="mt-5 flex items-start gap-3 rounded-2xl border border-brand-100 bg-tint/70 p-4"
        aria-label={tx("দাতার গোপনীয়তা")}
      >
        <LockKeyhole
          className="mt-0.5 h-5 w-5 shrink-0 text-brand"
          aria-hidden="true"
        />
        <p className="text-sm leading-6 text-ink-2">
          {tx("প্রকাশ্য তালিকায় ফোন নম্বর দেখা যায় না। লগইন ছাড়াই নম্বরের অনুরোধ পাঠান; মনোনীত দায়িত্বশীল অফলাইনে যাচাই করে অনুমোদন দিলে ব্যক্তিগত লিংকে নম্বর দেখা যাবে।")}
        </p>
      </aside>


      {contactRequestDonor && (
        <DonorPhoneRequestDialog
          donor={contactRequestDonor}
          onClose={() => setContactRequestDonor(null)}
        />
      )}
    </div>
  );
}
