"use client";

// =====================================================================
// রক্তপ্রার্থী (Blood Seekers) — live public blood-request directory.
// It uses the safe public projection returned by useLiveRequests; contact
// details are only revealed through the existing rate-limited API route.
// =====================================================================

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  RotateCw,
  Search,
  SlidersHorizontal,
  Siren,
} from "lucide-react";
import { BLOOD_GROUPS, DISTRICTS, upazilasOf } from "@/data/constants";
import RequestCard from "@/components/RequestCard";
import LiveBadge from "@/components/LiveBadge";
import Reveal from "@/components/Reveal";
import { useLiveRequests } from "@/lib/useLiveRequests";
import { getRequestStatus } from "@/lib/request";
import { t } from "@/lib/i18n";
import { useLang, useTr } from "@/lib/useLang";
import { numLocaleOf } from "@/lib/format";
import {
  replaceFilterQuery,
  requestFilterQuery,
  type RequestDirectoryFilters,
} from "@/lib/filterParams";

const PAGE_SIZE = 12;

export default function BloodSeekersClient({
  initialFilters,
}: {
  initialFilters: RequestDirectoryFilters;
}) {
  return <SeekersContent initialFilters={initialFilters} />;
}

function SeekersContent({ initialFilters }: { initialFilters: RequestDirectoryFilters }) {
  const { t: tx } = useTr();
  const lang = useLang();
  const en = lang === "en";
  const locale = numLocaleOf(lang);
  // URL-ই ফিল্টারের সত্য: "O+ ছাতক" তালিকা শেয়ার করা যায়, ব্যাক করলে ফেরে।
  const [group, setGroup] = useState(initialFilters.group);
  const [district, setDistrict] = useState(initialFilters.district);
  const [upazila, setUpazila] = useState(initialFilters.upazila);
  const [query, setQuery] = useState(initialFilters.q);
  const [urgentOnly, setUrgentOnly] = useState(initialFilters.urgent);
  const [includeClosed, setIncludeClosed] = useState(initialFilters.open);
  const [page, setPage] = useState(initialFilters.page);

  const { requests, loading, error, freshIds, live, lastUpdated, refresh } =
    useLiveRequests({
      limit: 100,
      group,
      upazila,
      includeClosed,
    });

  const filtered = useMemo(() => {
    let list = requests;
    if (district)
      list = list.filter((request) => request.district === district);
    if (urgentOnly)
      list = list.filter((request) =>
        ["critical", "urgent"].includes(getRequestStatus(request, en).key),
      );
    const term = query.trim().toLocaleLowerCase();
    if (term) {
      list = list.filter((request) =>
        [
          request.patient_name,
          request.hospital,
          request.district,
          request.upazila,
          request.contact_name,
        ].some((value) => (value ?? "").toLocaleLowerCase().includes(term)),
      );
    }
    return list;
  }, [requests, district, urgentOnly, query, en]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageRequests = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );
  const grouped = useMemo(() => {
    const map = new Map<string, typeof pageRequests>();
    for (const request of pageRequests) {
      const list = map.get(request.blood_group) ?? [];
      list.push(request);
      map.set(request.blood_group, list);
    }
    return Array.from(map.entries()).sort((a, b) => b[1].length - a[1].length);
  }, [pageRequests]);
  const urgentCount = useMemo(
    () =>
      filtered.filter((request) =>
        ["critical", "urgent"].includes(getRequestStatus(request, en).key),
      ).length,
    [filtered, en],
  );
  const hasFilter = Boolean(
    group || district || upazila || query.trim() || urgentOnly || includeClosed,
  );

  const filtersMounted = useRef(false);
  useEffect(() => {
    // প্রথম রেন্ডারে URL-এর page অক্ষত থাকবে; শুধু ফিল্টার বদলালে ১-এ ফেরে।
    if (!filtersMounted.current) {
      filtersMounted.current = true;
      return;
    }
    setPage(1);
  }, [group, district, upazila, query, urgentOnly, includeClosed]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = requestFilterQuery(
        {
          group,
          district,
          upazila,
          q: query,
          urgent: urgentOnly,
          open: includeClosed,
          page,
        },
        { allowOpen: true },
      );
      replaceFilterQuery("/blood-seekers", next);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [group, district, upazila, query, urgentOnly, includeClosed, page]);
  useEffect(() => {
    if (!loading && page > pageCount) setPage(pageCount);
  }, [loading, page, pageCount]);

  const clearFilters = () => {
    setGroup("");
    setDistrict("");
    setUpazila("");
    setQuery("");
    setUrgentOnly(false);
    setIncludeClosed(false);
    setPage(1);
  };

  return (
    <div className="container-page py-8 sm:py-12">
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div className="max-w-2xl">
          <span className="eyebrow">{tx("Listed requests")}</span>
          <h1 className="page-title mt-3">{t("seekers.title", lang)}</h1>
          <p className="mt-3 text-base leading-7 text-ink-2">
            {t("seekers.desc", lang)}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <LiveBadge live={live} lastUpdated={lastUpdated} en={en} />
            <span className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-blood-50 dark:bg-blood-950 px-3 text-xs font-bold text-blood dark:text-blood-300">
              <Siren className="h-3.5 w-3.5" aria-hidden="true" />
              {urgentCount.toLocaleString(locale)} {tx("urgent")}
            </span>
            <button
              type="button"
              onClick={() => void refresh()}
              className="focus-ring inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold text-ink-2 hover:bg-surface-2"
              aria-label={tx("Refresh requests")}
            >
              <RotateCw className="h-4 w-4" aria-hidden="true" />
              {tx("Refresh")}
            </button>
          </div>
        </div>
        <Link href="/request-blood" className="btn-blood min-h-12 shrink-0">
          {t("seekers.new", lang)}
        </Link>
      </header>

      <section
        className="border border-line bg-surface shadow-xs mt-7 rounded-2xl p-4 shadow-sm sm:p-6"
        aria-label={tx("Filter blood seekers")}
      >
        <div className="mb-4 flex items-center gap-2 text-sm font-bold text-ink">
          <SlidersHorizontal
            className="h-4 w-4 text-brand"
            aria-hidden="true"
          />
          {tx("Find a blood seeker")}
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div>
            <label htmlFor="seeker-group-filter" className="label">
              {t("donors.group", lang)}
            </label>
            <select
              id="seeker-group-filter"
              className="input min-h-12"
              value={group}
              onChange={(event) => setGroup(event.target.value)}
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
            <label htmlFor="seeker-district-filter" className="label">
              {t("donors.district", lang)}
            </label>
            <select
              id="seeker-district-filter"
              className="input min-h-12"
              value={district}
              onChange={(event) => {
                setDistrict(event.target.value);
                setUpazila("");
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
            <label htmlFor="seeker-upazila-filter" className="label">
              {t("donors.upazila", lang)}
            </label>
            <select
              id="seeker-upazila-filter"
              className="input min-h-12"
              value={upazila}
              onChange={(event) => setUpazila(event.target.value)}
              disabled={!district}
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
            <label htmlFor="seeker-search" className="label">
              {t("seekers.search", lang)}
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3"
                aria-hidden="true"
              />
              <input
                id="seeker-search"
                type="search"
                maxLength={80}
                className="input min-h-12 pl-10"
                placeholder={tx("Patient, hospital, area")}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <div className="flex flex-wrap items-center gap-2 sm:gap-4">
            <label
              htmlFor="seeker-urgent-only"
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg pr-2 text-sm font-medium text-ink-2"
            >
              <input
                id="seeker-urgent-only"
                type="checkbox"
                checked={urgentOnly}
                onChange={(event) => setUrgentOnly(event.target.checked)}
                className="h-5 w-5 rounded border-line-strong text-blood focus:ring-blood-500"
              />
              {t("seekers.onlyUrgent", lang)}
            </label>
            <label
              htmlFor="seeker-include-closed"
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg pr-2 text-sm font-medium text-ink-2"
            >
              <input
                id="seeker-include-closed"
                type="checkbox"
                checked={includeClosed}
                onChange={(event) => setIncludeClosed(event.target.checked)}
                className="h-5 w-5 rounded border-line-strong text-brand focus:ring-brand-500"
              />
              {t("seekers.includeClosed", lang)}
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <p
              className="text-sm text-ink-2"
              aria-live="polite"
              aria-atomic="true"
            >
              {loading
                ? tx("Loading requests…")
                : `${filtered.length.toLocaleString(locale)} ${tx("requests")}`}
            </p>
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

      <section className="mt-7" aria-label={tx("Blood seeker results")}>
        {error ? (
          <div
            className="border border-line bg-surface shadow-xs rounded-2xl p-8 text-center sm:p-12"
            role="alert"
          >
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blood-50 dark:bg-blood-950 text-blood dark:text-blood-300">
              <AlertCircle className="h-6 w-6" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-lg font-bold text-ink">
              {tx("Requests could not be loaded")}
            </h2>
            <p className="mt-2 text-sm text-ink-2">
              {tx("Check your connection and try again.")}
            </p>
            <button
              type="button"
              onClick={() => void refresh()}
              className="btn-primary mt-5 min-h-11"
            >
              <RotateCw className="h-4 w-4" aria-hidden="true" />
              {tx("Try again")}
            </button>
          </div>
        ) : loading ? (
          <div
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
            role="status"
            aria-label={tx("Loading requests")}
          >
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="border border-line bg-surface shadow-xs h-64 animate-pulse rounded-2xl"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="border border-line bg-surface shadow-xs rounded-2xl p-8 text-center sm:p-12">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-tint text-on-tint">
              <Search className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-lg font-bold text-ink">
              {hasFilter
                ? tx("No requests match these filters")
                : tx("No blood requests listed right now")}
            </h2>
            <p className="mt-2 text-sm text-ink-2">
              {hasFilter
                ? en
                  ? "No request matches these filters. The list may be incomplete or delayed; no result here does not mean no one needs blood. For urgent needs, contact a hospital or blood bank."
                  : "এই ফিল্টারে কোনো অনুরোধ মেলেনি। তালিকা অসম্পূর্ণ বা দেরিতে হালনাগাদ হতে পারে; ফল না থাকা মানে কারও রক্তের প্রয়োজন নেই—এমন নয়। জরুরি প্রয়োজনে হাসপাতাল বা ব্লাড ব্যাংকে যোগাযোগ করুন।"
                : en
                  ? "The list may be incomplete or delayed; no listed request does not mean no one needs blood. For urgent needs, contact a hospital or blood bank."
                  : "তালিকা অসম্পূর্ণ বা দেরিতে হালনাগাদ হতে পারে; কোনো অনুরোধ তালিকাভুক্ত না থাকা মানে কারও রক্তের প্রয়োজন নেই—এমন নয়। জরুরি প্রয়োজনে হাসপাতাল বা ব্লাড ব্যাংকে যোগাযোগ করুন।"}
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
              <Link href="/request-blood" className="btn-blood min-h-11">
                {t("seekers.new", lang)}
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            {grouped.map(([bloodGroup, list]) => (
              <section
                key={bloodGroup}
                aria-labelledby={`seeker-group-${bloodGroup.replace("+", "plus").replace("-", "negative")}`}
              >
                <div className="mb-4 flex flex-wrap items-center gap-3">
                  <h2
                    id={`seeker-group-${bloodGroup.replace("+", "plus").replace("-", "negative")}`}
                    className="font-display text-lg font-bold text-ink"
                  >
                    {tx("Group")} {bloodGroup}
                  </h2>
                  <span className="inline-flex min-h-7 items-center rounded-full bg-blood-50 dark:bg-blood-950 px-3 text-xs font-semibold text-blood dark:text-blood-300">
                    {list.length.toLocaleString(locale)} {tx("requests")}
                  </span>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {list.map((request, index) => (
                    <Reveal key={request.id} delay={(index % 3) * 60}>
                      <div
                        className={
                          freshIds.has(request.id)
                            ? "animate-pop h-full rounded-2xl ring-2 ring-blood-500/60"
                            : "h-full"
                        }
                      >
                        <RequestCard req={request} lang={lang} />
                      </div>
                    </Reveal>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </section>

      {!loading && !error && filtered.length > PAGE_SIZE && (
        <nav
          className="mt-8 flex flex-wrap items-center justify-between gap-3"
          aria-label={tx("Seeker result pages")}
        >
          <button
            type="button"
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            disabled={page <= 1}
            className="btn-outline min-h-11 disabled:pointer-events-none disabled:opacity-50"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            {tx("Previous")}
          </button>
          <p className="text-sm font-medium text-ink-2" aria-live="polite">
            {en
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
            {tx("Next")}
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </nav>
      )}
    </div>
  );
}
