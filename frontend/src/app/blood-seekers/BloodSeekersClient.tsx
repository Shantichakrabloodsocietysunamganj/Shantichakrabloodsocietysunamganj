"use client";

// =====================================================================
// রক্তপ্রার্থী (Blood Seekers) — live public blood-request directory.
// It uses the safe public projection returned by useLiveRequests; contact
// details are only revealed through the existing rate-limited API route.
// =====================================================================

import { useEffect, useMemo, useState } from "react";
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
import RequesterCard from "@/components/RequesterCard";
import LiveBadge from "@/components/LiveBadge";
import Reveal from "@/components/Reveal";
import { useLiveRequests } from "@/lib/useLiveRequests";
import { getRequestStatus } from "@/lib/request";
import { t } from "@/lib/i18n";
import { useLang, useTr } from "@/lib/useLang";

const PAGE_SIZE = 12;

export default function BloodSeekersClient() {
  return <SeekersContent />;
}

function SeekersContent() {
  const { t: tx } = useTr();
  const lang = useLang();
  const en = lang === "en";
  const locale = en ? "en-US" : "bn-BD";

  const [group, setGroup] = useState("");
  const [district, setDistrict] = useState("");
  const [upazila, setUpazila] = useState("");
  const [query, setQuery] = useState("");
  const [urgentOnly, setUrgentOnly] = useState(false);
  const [includeClosed, setIncludeClosed] = useState(false);
  const [page, setPage] = useState(1);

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

  useEffect(() => {
    setPage(1);
  }, [group, district, upazila, query, urgentOnly, includeClosed]);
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
          <span className="eyebrow">
            {en ? "Live requests" : "লাইভ অনুরোধ"}
          </span>
          <h1 className="page-title mt-3">{t("seekers.title", lang)}</h1>
          <p className="mt-3 text-base leading-7 text-ink-2">
            {t("seekers.desc", lang)}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <LiveBadge live={live} lastUpdated={lastUpdated} en={en} />
            <span className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-blood-50 px-3 text-xs font-bold text-blood-700">
              <Siren className="h-3.5 w-3.5" aria-hidden="true" />
              {urgentCount.toLocaleString(locale)} {en ? "urgent" : "জরুরি"}
            </span>
            <button
              type="button"
              onClick={() => void refresh()}
              className="focus-ring inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold text-ink-2 hover:bg-surface-2"
              aria-label={en ? "Refresh requests" : "অনুরোধ রিফ্রেশ করুন"}
            >
              <RotateCw className="h-4 w-4" aria-hidden="true" />
              {en ? "Refresh" : "রিফ্রেশ"}
            </button>
          </div>
        </div>
        <Link href="/request-blood" className="btn-blood min-h-12 shrink-0">
          {t("seekers.new", lang)}
        </Link>
      </header>

      <section
        className="border border-line bg-surface shadow-xs mt-7 rounded-3xl p-4 shadow-sm sm:p-6"
        aria-label={
          en ? "Filter blood seekers" : "রক্তপ্রার্থীর তালিকা ফিল্টার"
        }
      >
        <div className="mb-4 flex items-center gap-2 text-sm font-bold text-ink">
          <SlidersHorizontal
            className="h-4 w-4 text-brand-600"
            aria-hidden="true"
          />
          {en ? "Find a blood seeker" : "রক্তপ্রার্থী খুঁজুন"}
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
                placeholder={
                  en ? "Patient, hospital, area" : "রোগী, হাসপাতাল, এলাকা"
                }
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
                className="h-5 w-5 rounded border-line-strong text-blood-600 focus:ring-blood-500"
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
                className="h-5 w-5 rounded border-line-strong text-brand-600 focus:ring-brand-500"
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
                ? en
                  ? "Loading requests…"
                  : "অনুরোধ লোড হচ্ছে…"
                : `${filtered.length.toLocaleString(locale)} ${en ? "requests" : "টি অনুরোধ"}`}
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
        </div>
      </section>

      <section
        className="mt-7"
        aria-label={en ? "Blood seeker results" : "রক্তপ্রার্থীর ফলাফল"}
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
              {en
                ? "Requests could not be loaded"
                : "অনুরোধের তালিকা আনা যায়নি"}
            </h2>
            <p className="mt-2 text-sm text-ink-2">
              {en
                ? "Check your connection and try again."
                : "ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।"}
            </p>
            <button
              type="button"
              onClick={() => void refresh()}
              className="btn-primary mt-5 min-h-11"
            >
              <RotateCw className="h-4 w-4" aria-hidden="true" />
              {en ? "Try again" : "আবার চেষ্টা করুন"}
            </button>
          </div>
        ) : loading ? (
          <div
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
            role="status"
            aria-label={en ? "Loading requests" : "অনুরোধ লোড হচ্ছে"}
          >
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="border border-line bg-surface shadow-xs h-64 animate-pulse rounded-2xl"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="border border-line bg-surface shadow-xs rounded-3xl p-8 text-center sm:p-12">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-tint text-brand-700">
              <Search className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-lg font-bold text-ink">
              {hasFilter
                ? en
                  ? "No requests match these filters"
                  : "এই ফিল্টারে কোনো অনুরোধ পাওয়া যায়নি"
                : en
                  ? "No blood requests listed right now"
                  : "এই মুহূর্তে কোনো রক্তের অনুরোধ তালিকাভুক্ত নেই"}
            </h2>
            <p className="mt-2 text-sm text-ink-2">
              {en
                ? "Try a different area or blood group, or create a new request."
                : "অন্য এলাকা বা রক্তের গ্রুপ বেছে দেখুন, অথবা নতুন অনুরোধ তৈরি করুন।"}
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
                    {en ? "Group" : "গ্রুপ"} {bloodGroup}
                  </h2>
                  <span className="inline-flex min-h-7 items-center rounded-full bg-blood-50 px-3 text-xs font-semibold text-blood-700">
                    {list.length.toLocaleString(locale)}{" "}
                    {en ? "requests" : "টি অনুরোধ"}
                  </span>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {list.map((request, index) => (
                    <Reveal key={request.id} delay={(index % 3) * 60}>
                      <RequesterCard
                        req={request}
                        lang={lang}
                        fresh={freshIds.has(request.id)}
                      />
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
          aria-label={
            en ? "Seeker result pages" : "রক্তপ্রার্থীর ফলাফলের পৃষ্ঠা"
          }
        >
          <button
            type="button"
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            disabled={page <= 1}
            className="btn-outline min-h-11 disabled:pointer-events-none disabled:opacity-50"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            {en ? "Previous" : "আগের পৃষ্ঠা"}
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
            {en ? "Next" : "পরের পৃষ্ঠা"}
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </nav>
      )}
    </div>
  );
}
