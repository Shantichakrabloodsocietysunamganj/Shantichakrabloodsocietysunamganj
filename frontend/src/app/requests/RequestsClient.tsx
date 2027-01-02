"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ChevronDown,
  RotateCw,
  Search,
  Siren,
  SlidersHorizontal,
} from "lucide-react";
import { BLOOD_GROUPS, DISTRICTS, upazilasOf } from "@/data/constants";
import RequestCard from "@/components/RequestCard";
import RequestGroupTabs from "./RequestGroupTabs";
import LiveBadge from "@/components/LiveBadge";
import Reveal from "@/components/Reveal";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Callout } from "@/components/ui/Callout";
import { EmptyState } from "@/components/ui/EmptyState";
import StatTile from "@/components/ui/StatTile";
import { SearchField } from "@/components/ui/SearchField";
import { FormField } from "@/components/ui/FormField";
import Sheet from "@/components/ui/Sheet";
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

/**
 * RequestFilterFields — ফিল্টার ক্ষেত্রসমূহ (identifier গুলো useId দিয়ে,
 * তাই ডেস্কটপ কার্ড ও মোবাইল Sheet — দুই instance-এও id সংঘর্ষ হয় না)।
 */
function RequestFilterFields({
  group,
  district,
  upazila,
  query,
  urgentOnly,
  includeClosed,
  onGroupChange,
  onDistrictChange,
  onUpazilaChange,
  onQueryChange,
  onUrgentOnlyChange,
  onIncludeClosedChange,
}: {
  group: string;
  district: string;
  upazila: string;
  query: string;
  urgentOnly: boolean;
  includeClosed: boolean;
  onGroupChange: (v: string) => void;
  onDistrictChange: (v: string) => void;
  onUpazilaChange: (v: string) => void;
  onQueryChange: (v: string) => void;
  onUrgentOnlyChange: (v: boolean) => void;
  onIncludeClosedChange: (v: boolean) => void;
}) {
  const { t: tx } = useTr();
  const lang = useLang();
  const uid = useId().replace(/:/g, "");
  const groupId = `${uid}-group`;
  const districtId = `${uid}-district`;
  const upazilaId = `${uid}-upazila`;
  const searchId = `${uid}-search`;
  const urgentId = `${uid}-urgent`;
  const closedId = `${uid}-closed`;

  return (
    <>
<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div>
            <label htmlFor={groupId} className="label">
              {t("donors.group", lang)}
            </label>
            <select
              id={groupId}
              className="input min-h-12"
              value={group}
              onChange={(event) => onGroupChange(event.target.value)}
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
            <label htmlFor={districtId} className="label">
              {t("donors.district", lang)}
            </label>
            <select
              id={districtId}
              className="input min-h-12"
              value={district}
              onChange={(event) => {
                onDistrictChange(event.target.value);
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
            <label htmlFor={upazilaId} className="label">
              {t("donors.upazila", lang)}
            </label>
            <select
              id={upazilaId}
              className="input min-h-12"
              value={upazila}
              onChange={(event) => onUpazilaChange(event.target.value)}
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
            <FormField label={tx("Search name or place")}>
              <SearchField
                id={searchId}
                value={query}
                onChange={onQueryChange}
                placeholder={tx("Patient, hospital, area")}
                ariaLabel={tx("Search name or place")}
              />
            </FormField>
          </div>
        </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-4"><label
              htmlFor={urgentId}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg pr-2 text-sm font-medium text-ink-2"
            >
              <input
                id={urgentId}
                type="checkbox"
                checked={urgentOnly}
                onChange={(event) => onUrgentOnlyChange(event.target.checked)}
                className="h-5 w-5 rounded border-line-strong text-blood focus:ring-blood-500"
              />
              {tx("Urgent or critical only")}
            </label>
            <label
              htmlFor={closedId}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg pr-2 text-sm font-medium text-ink-2"
            >
              <input
                id={closedId}
                type="checkbox"
                checked={includeClosed}
                onChange={(event) => onIncludeClosedChange(event.target.checked)}
                className="h-5 w-5 rounded border-line-strong text-blood focus:ring-blood-500"
              />
              {t("seekers.includeClosed", lang)}
            </label>
          </div>
    </>
  );
}

export default function RequestsPage({
  initialFilters,
}: {
  initialFilters: RequestDirectoryFilters;
}) {
  const { t: tx } = useTr();
  const lang = useLang();
  const en = lang === "en";
  const locale = numLocaleOf(lang);
  // URL-ই ফিল্টারের সত্য: সার্ভার প্রথম HTML-ই সঠিক তালিকায় আনে,
  // আর বদলালে history.replaceState দিয়ে লিংক হালনাগাদ থাকে।
  const [group, setGroup] = useState(initialFilters.group);
  const [district, setDistrict] = useState(initialFilters.district);
  const [upazila, setUpazila] = useState(initialFilters.upazila);
  const [query, setQuery] = useState(initialFilters.q);
  const [urgentOnly, setUrgentOnly] = useState(initialFilters.urgent);
  const [includeClosed, setIncludeClosed] = useState(initialFilters.open);
  const [page, setPage] = useState(initialFilters.page);
  const [mobileFilters, setMobileFilters] = useState(false);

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
  // Facebook feed-এর মতো "আরও দেখুন" চাপলে আগের কার্ডগুলো হারায় না;
  // প্রতি চাপে পরবর্তী PAGE_SIZE রেকর্ড cumulative list-এ যোগ হয়।
  const visibleRequests = filtered.slice(0, currentPage * PAGE_SIZE);
  const hasMore = visibleRequests.length < filtered.length;
  const hasFilter = Boolean(
    group || district || upazila || query.trim() || urgentOnly || includeClosed,
  );
  const urgentCount = useMemo(
    () =>
      filtered.filter((request) =>
        ["critical", "urgent"].includes(getRequestStatus(request, en).key),
      ).length,
    [filtered, en],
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

  // টাইপ করার সময় প্রতি অক্ষরে URL বদলাব না; ২৫০ms থামলে একবার লিখব।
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
      replaceFilterQuery("/requests", next);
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

  const handleDistrict = (value: string) => {
    setDistrict(value);
    setUpazila("");
  };

  const filterFields = (
    <RequestFilterFields
      group={group}
      district={district}
      upazila={upazila}
      query={query}
      urgentOnly={urgentOnly}
      includeClosed={includeClosed}
      onGroupChange={setGroup}
      onDistrictChange={handleDistrict}
      onUpazilaChange={setUpazila}
      onQueryChange={setQuery}
      onUrgentOnlyChange={setUrgentOnly}
      onIncludeClosedChange={setIncludeClosed}
    />
  );

  return (
    <div className="container-page py-8 sm:py-12">
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div className="max-w-2xl">
          <span className="eyebrow">{tx("Requests marked active")}</span>
          <h1 className="page-title mt-3">{t("requests.title", lang)}</h1>
          <p className="mt-3 text-base leading-7 text-ink-2">
            {t("requests.desc", lang)}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <LiveBadge live={live} lastUpdated={lastUpdated} en={en} />
            <Badge tone="blood" dot>
              <Siren className="h-3.5 w-3.5" aria-hidden="true" />
              {urgentCount.toLocaleString(locale)} {tx("urgent")}
            </Badge>
          </div>
        </div>
        <Link href="/request-blood" className="btn-blood min-h-12 shrink-0">
          {t("requests.new", lang)}
        </Link>
      </header>

      <div className="mt-5">
        <RequestGroupTabs lang={lang} value={group} onChange={setGroup} />
      </div>

      <Reveal className="mt-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <StatTile
            tone="blood"
            icon={<Siren className="h-4 w-4" aria-hidden="true" />}
            label={tx("Urgent or critical")}
            value={urgentCount.toLocaleString(locale)}
          />
          <StatTile
            tone="brand"
            label={tx("Matching requests")}
            value={filtered.length.toLocaleString(locale)}
            hint={live ? tx("Updated live") : undefined}
          />
        </div>
      </Reveal>

      <div className="mt-7 hidden lg:block">
        <Card aria-label={tx("Filter blood requests")}>
        <CardHeader
          icon={<SlidersHorizontal className="h-5 w-5" aria-hidden="true" />}
          title={tx("Find a request")}
        />
        <CardBody>
        {filterFields}
        <div className="mt-4 flex flex-wrap items-center justify-end gap-3 border-t border-line pt-4">
          <div className="flex flex-wrap items-center gap-3">
            <p
              className="text-sm text-ink-2"
              aria-live="polite"
              aria-atomic="true"
            >
              {loading
                ? tx("Loading requests…")
                : `${filtered.length.toLocaleString(locale)} ${t("requests.countLabel", lang)}`}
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
            <button
              type="button"
              onClick={() => void refresh()}
              className="focus-ring inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-ink-2 hover:bg-surface-2"
              aria-label={tx("Refresh requests")}
            >
              <RotateCw className="h-4 w-4" aria-hidden="true" />
              {tx("Refresh")}
            </button>
          </div>
        </div>
        </CardBody>
        </Card>
        </div>

      <div className="mt-5 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileFilters(true)}
          className="btn-outline min-h-11 gap-2"
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          {tx("Find a request")}
          {hasFilter && (
            <span className="h-2 w-2 rounded-full bg-blood-500" aria-hidden="true" />
          )}
        </button>
      </div>
      <Sheet
        open={mobileFilters}
        onClose={() => setMobileFilters(false)}
        title={tx("Find a request")}
        footer={
          hasFilter ? (
            <button
              type="button"
              onClick={clearFilters}
              className="focus-ring inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-brand hover:bg-tint"
            >
              {t("donors.clearFilters", lang)}
            </button>
          ) : undefined
        }
      >
        {filterFields}
      </Sheet>

      <section
        id="request-feed-results"
        className="mt-7"
        aria-labelledby="request-feed-title"
      >
        <div className="mx-auto mb-4 flex max-w-2xl flex-wrap items-end justify-between gap-2 px-1">
          <h2
            id="request-feed-title"
            className="font-display text-xl font-bold text-ink"
          >
            {t("requests.feedTitle", lang)}
          </h2>
          <p className="text-sm font-medium text-ink-2" aria-live="polite">
            {filtered.length.toLocaleString(locale)} {t("requests.countLabel", lang)}
          </p>
        </div>
        {error ? (
          <Card className="p-8 text-center sm:p-12">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blood-50 dark:bg-blood-950 text-blood dark:text-blood-300">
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
          </Card>
        ) : loading ? (
          <div
            className="mx-auto grid max-w-2xl gap-4"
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
          <EmptyState
            icon={<Search className="h-6 w-6" aria-hidden="true" />}
            title={
              hasFilter
                ? tx("No requests match these filters")
                : tx("No requests marked active are listed right now")
            }
            description={
              hasFilter
                ? en
                  ? "No request matches these filters. The list may be incomplete or delayed; no result here does not mean no one needs blood. For urgent needs, contact a hospital or blood bank."
                  : "এই ফিল্টারে কোনো অনুরোধ মেলেনি। তালিকা অসম্পূর্ণ বা দেরিতে হালনাগাদ হতে পারে; ফল না থাকা মানে কারও রক্তের প্রয়োজন নেই—এমন নয়। জরুরি প্রয়োজনে হাসপাতাল বা ব্লাড ব্যাংকে যোগাযোগ করুন।"
                : en
                  ? "The list may be incomplete or delayed; no listed request does not mean no one needs blood. For urgent needs, contact a hospital or blood bank."
                  : "তালিকা অসম্পূর্ণ বা দেরিতে হালনাগাদ হতে পারে; কোনো অনুরোধ তালিকাভুক্ত না থাকা মানে কারও রক্তের প্রয়োজন নেই—এমন নয়। জরুরি প্রয়োজনে হাসপাতাল বা ব্লাড ব্যাংকে যোগাযোগ করুন।"
            }
            action={
              hasFilter
                ? {
                    label: t("donors.clearFilters", lang),
                    onClick: clearFilters,
                  }
                : {
                    label: tx("রক্তের অনুরোধ করুন"),
                    href: "/request-blood",
                  }
            }
          />
        ) : (
          <div className="mx-auto grid max-w-2xl gap-4">
            {visibleRequests.map((request, index) => (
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

      {!loading && !error && hasMore && (
        <div className="mx-auto mt-6 max-w-2xl text-center">
          <button
            type="button"
            onClick={() =>
              setPage((current) => Math.min(pageCount, current + 1))
            }
            className="btn-outline min-h-12 w-full sm:w-auto"
          >
            {t("requests.loadMore", lang)}
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          </button>
          <p className="mt-2 text-sm font-medium text-ink-2" aria-live="polite">
            {visibleRequests.length.toLocaleString(locale)} / {filtered.length.toLocaleString(locale)} {t("requests.countLabel", lang)}
          </p>
        </div>
      )}
    </div>
  );
}
