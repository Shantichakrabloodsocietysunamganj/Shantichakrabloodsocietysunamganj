"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  RotateCw,
  Search,
  Siren,
  SlidersHorizontal,
} from "lucide-react";
import { BLOOD_GROUPS, DISTRICTS, upazilasOf } from "@/data/constants";
import RequestCard from "@/components/RequestCard";
import LiveBadge from "@/components/LiveBadge";
import Reveal from "@/components/Reveal";
import { useLiveRequests } from "@/lib/useLiveRequests";
import { getRequestStatus } from "@/lib/request";
import { t } from "@/lib/i18n";
import { useLang, useTr } from "@/lib/useLang";

const PAGE_SIZE = 12;

export default function RequestsPage() {
  const { t: tx } = useTr();
  const lang = useLang();
  const en = lang === "en";
  const locale = en ? "en-US" : "bn-BD";
  const [group, setGroup] = useState("");
  const [district, setDistrict] = useState("");
  const [upazila, setUpazila] = useState("");
  const [query, setQuery] = useState("");
  const [urgentOnly, setUrgentOnly] = useState(false);
  const [page, setPage] = useState(1);

  const { requests, loading, error, freshIds, live, lastUpdated, refresh } =
    useLiveRequests({
      limit: 100,
      group,
      upazila,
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
  const hasFilter = Boolean(
    group || district || upazila || query.trim() || urgentOnly,
  );
  const urgentCount = useMemo(
    () =>
      filtered.filter((request) =>
        ["critical", "urgent"].includes(getRequestStatus(request, en).key),
      ).length,
    [filtered, en],
  );

  useEffect(() => {
    setPage(1);
  }, [group, district, upazila, query, urgentOnly]);
  useEffect(() => {
    if (!loading && page > pageCount) setPage(pageCount);
  }, [loading, page, pageCount]);

  const clearFilters = () => {
    setGroup("");
    setDistrict("");
    setUpazila("");
    setQuery("");
    setUrgentOnly(false);
    setPage(1);
  };

  return (
    <div className="container-page py-8 sm:py-12">
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div className="max-w-2xl">
          <span className="eyebrow">
            {en ? "Open blood requests" : "চলমান রক্তের অনুরোধ"}
          </span>
          <h1 className="page-title mt-3">{t("requests.title", lang)}</h1>
          <p className="mt-3 text-base leading-7 text-ink-2">
            {t("requests.desc", lang)}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <LiveBadge live={live} lastUpdated={lastUpdated} en={en} />
            <span className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-blood-50 px-3 text-xs font-bold text-blood-700">
              <Siren className="h-3.5 w-3.5" aria-hidden="true" />
              {urgentCount.toLocaleString(locale)} {en ? "urgent" : "জরুরি"}
            </span>
            <Link
              href="/blood-seekers"
              className="chip border border-line text-brand-700 hover:bg-surface-2"
            >
              {t("seekers.viewAll", lang)}
            </Link>
          </div>
        </div>
        <Link href="/request-blood" className="btn-blood min-h-12 shrink-0">
          {t("requests.new", lang)}
        </Link>
      </header>

      <section
        className="border border-line bg-surface shadow-xs mt-7 rounded-3xl p-4 shadow-sm sm:p-6"
        aria-label={en ? "Filter blood requests" : "রক্তের অনুরোধ ফিল্টার"}
      >
        <div className="mb-4 flex items-center gap-2 text-sm font-bold text-ink">
          <SlidersHorizontal
            className="h-4 w-4 text-brand-600"
            aria-hidden="true"
          />
          {en ? "Find a request" : "অনুরোধ খুঁজুন"}
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div>
            <label htmlFor="request-group-filter" className="label">
              {t("donors.group", lang)}
            </label>
            <select
              id="request-group-filter"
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
            <label htmlFor="request-district-filter" className="label">
              {t("donors.district", lang)}
            </label>
            <select
              id="request-district-filter"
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
            <label htmlFor="request-upazila-filter" className="label">
              {t("donors.upazila", lang)}
            </label>
            <select
              id="request-upazila-filter"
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
            <label htmlFor="request-search" className="label">
              {en ? "Search name or place" : "নাম বা এলাকা দিয়ে খুঁজুন"}
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3"
                aria-hidden="true"
              />
              <input
                id="request-search"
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
          <label
            htmlFor="urgent-only"
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg pr-2 text-sm font-medium text-ink-2"
          >
            <input
              id="urgent-only"
              type="checkbox"
              checked={urgentOnly}
              onChange={(event) => setUrgentOnly(event.target.checked)}
              className="h-5 w-5 rounded border-line-strong text-blood-600 focus:ring-blood-500"
            />
            {en ? "Urgent or critical only" : "শুধু জরুরি / সংকটাপন্ন"}
          </label>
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
            <button
              type="button"
              onClick={() => void refresh()}
              className="focus-ring inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-ink-2 hover:bg-surface-2"
              aria-label={en ? "Refresh requests" : "অনুরোধ রিফ্রেশ করুন"}
            >
              <RotateCw className="h-4 w-4" aria-hidden="true" />
              {en ? "Refresh" : "রিফ্রেশ"}
            </button>
          </div>
        </div>
      </section>

      <section
        className="mt-7"
        aria-label={en ? "Blood request results" : "রক্তের অনুরোধের ফলাফল"}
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
                  ? "No active requests listed right now"
                  : "এই মুহূর্তে কোনো চলমান অনুরোধ তালিকাভুক্ত নেই"}
            </h2>
            <p className="mt-2 text-sm text-ink-2">
              {en
                ? "Try a different area or blood group, or search the live seeker list."
                : "অন্য এলাকা বা রক্তের গ্রুপ বেছে দেখুন, অথবা লাইভ রক্তপ্রার্থী তালিকায় খুঁজুন।"}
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
              <Link href="/blood-seekers" className="btn-primary min-h-11">
                {t("seekers.viewAll", lang)}
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {pageRequests.map((request, index) => (
              <Reveal key={request.id} delay={(index % 3) * 50}>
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
        )}
      </section>

      {!loading && !error && filtered.length > PAGE_SIZE && (
        <nav
          className="mt-8 flex flex-wrap items-center justify-between gap-3"
          aria-label={en ? "Request result pages" : "অনুরোধের ফলাফলের পৃষ্ঠা"}
        >
          <button
            type="button"
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            disabled={currentPage <= 1}
            className="btn-outline min-h-11 disabled:pointer-events-none disabled:opacity-50"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            {en ? "Previous" : "আগের পৃষ্ঠা"}
          </button>
          <p className="text-sm font-medium text-ink-2" aria-live="polite">
            {en
              ? `Page ${currentPage} of ${pageCount}`
              : `পৃষ্ঠা ${currentPage.toLocaleString(locale)} / ${pageCount.toLocaleString(locale)}`}
          </p>
          <button
            type="button"
            onClick={() =>
              setPage((current) => Math.min(pageCount, current + 1))
            }
            disabled={currentPage >= pageCount}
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
