"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
} from "lucide-react";
import { BLOOD_COMPATIBILITY, BLOOD_GROUPS, DISTRICTS, upazilasOf } from "@/data/constants";
import { proximityTier } from "@/lib/community";
import type { PublicDonor } from "@/lib/types";
import DonorResults, { bloodGroupHeadingId } from "./DonorResults";
import BloodGroupOverview from "@/components/donors/BloodGroupOverview";
import { emptyOverview, toOverview, totalOf, type OverviewMap } from "@/components/donors/BloodGroupOverview";
import Reveal from "@/components/Reveal";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { FormField, Select } from "@/components/ui/FormField";
import { SearchField } from "@/components/ui/SearchField";
import { Callout } from "@/components/ui/Callout";
import { Badge } from "@/components/ui/Badge";
import { t } from "@/lib/i18n";
import { useLang, useTr } from "@/lib/useLang";
import { numLocaleOf } from "@/lib/format";
import { trackEvent } from "@/lib/analytics";
import dynamic from "next/dynamic";

// ফোন-অনুরোধ ডায়ালগ শুধু ক্লিকের পর দরকার — তাই আলাদা চাঙ্কে লোড হয়।
const DonorPhoneRequestDialog = dynamic(
  () => import("@/components/donors/DonorPhoneRequestDialog"),
  { ssr: false },
);

import SavedDirectoryFilter from "@/components/donors/SavedDirectoryFilter";

const PAGE_SIZE = 24;
const PUBLIC_DONOR_FIELDS = "id, full_name, blood_group, district, upazila, photo_url";

function safeSearchTerm(value: string) {
  return value
    .replace(/[^\u0980-\u09FFA-Za-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

export type DonorDirectoryInitial = {
  group: string;
  district: string;
  upazila: string;
  q: string;
  page: number;
  requestId: string | null;
  available?: boolean;
  /** Phase22: approximate-area anchor for closest-first ordering. */
  nearDistrict?: string;
  nearUpazila?: string;
};

export default function DonorsPage({ initial }: { initial: DonorDirectoryInitial }) {
  const { t: tx } = useTr();
  return <DonorsContent initial={initial} />;
}

function DonorsContent({ initial }: { initial: DonorDirectoryInitial }) {
  const { t: tx } = useTr();
  // Supabase ক্লায়েন্ট চাহিদা-অনুযায়ী: প্রথম পেইন্টে ডিরেক্টরি-শেল,
  // তারপর ডেটা। এতে এই পেজের প্রাথমিক JS প্রায় ৬০ kB হালকা হয়।
  const getClient = useMemo(
    () => async () => {
      const { createClient } = await import("@/lib/supabase/client");
      return createClient();
    },
    [],
  );
  const router = useRouter();
  const requestedDonorId = initial.requestId;
  const lang = useLang();
  const locale = numLocaleOf(lang);

  const [group, setGroup] = useState(initial.group);
  const [district, setDistrict] = useState(initial.district);
  const [upazila, setUpazila] = useState(initial.upazila);
  const [searchInput, setSearchInput] = useState(initial.q);
  const [q, setQ] = useState(initial.q);
  const [page, setPage] = useState(initial.page);
  const [availableOnly, setAvailableOnly] = useState(Boolean(initial.available));
  const [nearDistrict, setNearDistrict] = useState(initial.nearDistrict ?? "");
  const [nearUpazila, setNearUpazila] = useState(initial.nearUpazila ?? "");

  // Prefill the "near me" anchor from the signed-in donor's saved
  // preferred locations (phase23). URL params always win; signed-out
  // visitors and RPC failures simply leave the finder manual.
  useEffect(() => {
    if (initial.nearDistrict || initial.nearUpazila) return;
    let alive = true;
    (async () => {
      try {
        const supabase = await getClient();
        const { data, error } = await supabase.rpc("get_my_notification_preferences", {});
        if (!alive || error || !data || typeof data !== "object") return;
        const prefs = data as Record<string, unknown>;
        if (typeof prefs.preferred_district === "string" && prefs.preferred_district) {
          setNearDistrict(prefs.preferred_district);
        }
        if (typeof prefs.preferred_upazila === "string" && prefs.preferred_upazila) {
          setNearUpazila(prefs.preferred_upazila);
        }
      } catch {
        /* finder stays manual */
      }
    })();
    return () => {
      alive = false;
    };
  }, [getClient, initial.nearDistrict, initial.nearUpazila]);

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
        const supabase = await getClient();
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
  }, [getClient]);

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
      const supabase = await getClient();
      const startAt = (page - 1) * PAGE_SIZE;
      if (availableOnly) {
        // Consent-scoped RPC for donors who chose public listing AND are
        // currently marked available. Phone numbers are never returned.
        const { data, error: rpcError } = await supabase.rpc("search_public_donors", {
          p_blood_group: group || null,
          p_district: district || null,
          p_upazila: upazila || null,
          p_search: safeSearchTerm(q) || null,
          p_available_only: true,
          p_limit: PAGE_SIZE,
          p_offset: startAt,
        });
        if (rpcError) throw rpcError;
        const list = ((data ?? []) as Array<PublicDonor & { total_count?: number | string }>).map(
          ({ total_count: _totalCount, ...donor }) => donor,
        );
        const count = list.length > 0 ? Number((data as Array<{ total_count?: number | string }>)[0]?.total_count ?? list.length) : 0;
        setDonors(list);
        setResultCount(Number.isFinite(count) ? count : list.length);
        if (group || district || upazila || q) {
          trackEvent("donor_search", {
            blood_group: group || "all",
            district: district || "all",
            results: Number.isFinite(count) ? count : list.length,
          });
        }
        return;
      }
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
      const rawList = (data as PublicDonor[] | null) ?? [];
      // Phase22 directory path: annotate approximate-area tiers and
      // order this page closest-first (the RPC path orders globally).
      const list = rawList.map((d) => ({
        ...d,
        proximity_tier: proximityTier(d.district, d.upazila, nearDistrict, nearUpazila),
      }));
      if (nearDistrict || nearUpazila) {
        list.sort((a, b) => (a.proximity_tier ?? 2) - (b.proximity_tier ?? 2));
      }
      setDonors(list);
      setResultCount(count ?? list.length);
      // Phase 5 funnel: সার্চ করা হয়েছে কি না, ফল মিলল কি না —
      // নাম/সার্চ-লেখা কখনো পাঠানো হয় না, শুধু গ্রুপ/জেলা/সংখ্যা।
      if (group || district || upazila || q) {
        trackEvent("donor_search", {
          blood_group: group || "all",
          district: district || "all",
          results: count ?? list.length,
        });
      }
    } catch {
      // Never expose backend error details in the public UI.
      setError(true);
      setDonors([]);
      setResultCount(0);
    } finally {
      setLoading(false);
    }
  }, [getClient, group, district, upazila, q, page, availableOnly, nearDistrict, nearUpazila]);

  useEffect(() => {
    if (!requestedDonorId) return;
    let cancelled = false;
    const openRequest = async () => {
      const supabase = await getClient();
      const { data, error: requestError } = await supabase
        .from("public_donor_directory")
        .select(PUBLIC_DONOR_FIELDS)
        .eq("id", requestedDonorId)
        .maybeSingle();
      if (!cancelled && !requestError && data) setContactRequestDonor(data as PublicDonor);
    };
    void openRequest();
    return () => { cancelled = true; };
  }, [requestedDonorId, getClient]);

  useEffect(() => {
    void fetchDonors();
    const searchParams = new URLSearchParams();
    if (group) searchParams.set("group", group);
    if (district) searchParams.set("district", district);
    if (upazila) searchParams.set("upazila", upazila);
    if (nearDistrict) searchParams.set("near_district", nearDistrict);
    if (nearUpazila) searchParams.set("near_upazila", nearUpazila);
    if (q) searchParams.set("q", q);
    if (availableOnly) searchParams.set("available", "1");
    if (page > 1) searchParams.set("page", String(page));
    const queryString = searchParams.toString();
    router.replace(queryString ? `/donors?${queryString}` : "/donors", {
      scroll: false,
    });
  }, [fetchDonors, group, district, upazila, q, page, availableOnly, nearDistrict, nearUpazila, router]);

  const grouped = useMemo(() => {
    const map = new Map<string, PublicDonor[]>();
    for (const donor of donors) {
      const list = map.get(donor.blood_group) ?? [];
      list.push(donor);
      map.set(donor.blood_group, list);
    }
    return Array.from(map.entries()).sort((a, b) => b[1].length - a[1].length);
  }, [donors]);

  const hasFilter = Boolean(group || district || upazila || searchInput.trim() || availableOnly);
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
    setAvailableOnly(false);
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
        id="directory-filters" className="scroll-mt-28 mt-7"
        aria-label={tx("রক্তদাতা ফিল্টার")}
      >
        <Card>
        {/* Phase 2 (PLAN-2026-12-31): গ্রুপ চিপ ও সার্চ সবার আগে —
            মোবাইলেও, ভাঁজ-করা ফিল্টারের ভেতরে নয়। */}
        <div
          role="group"
          aria-label={t("donors.group", lang)}
          className="flex gap-2 overflow-x-auto pb-1"
        >
          {[
            { value: "", label: t("donors.allGroups", lang) },
            ...BLOOD_GROUPS.map((bloodGroup) => ({
              value: bloodGroup,
              label: bloodGroup,
            })),
          ].map((chip) => {
            const active = group === chip.value;
            return (
              <button
                key={chip.value || "all"}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setGroup(chip.value);
                  setPage(1);
                }}
                className={`min-h-12 shrink-0 rounded-full border px-4 text-base font-extrabold transition-colors ${
                  active
                    ? "border-blood-600 bg-blood-600 text-white"
                    : "border-line bg-surface text-ink hover:border-line-strong hover:bg-surface-2"
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
        <div className="mt-4">
            <FormField label={t("donors.search", lang)} htmlFor="donor-search">
              <SearchField
                id="donor-search"
                maxLength={80}
                className="min-h-12"
                placeholder={tx("নাম বা এলাকা লিখুন")}
                ariaLabel={t("donors.search", lang)}
                value={searchInput}
                onChange={(value) => setSearchInput(value)}
              />
            </FormField>
        </div>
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
        <CardHeader
          icon={<SlidersHorizontal className="h-4 w-4" aria-hidden="true" />}
          title={tx("খোঁজ আরও নির্দিষ্ট করুন")}
          className="hidden sm:flex"
        />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <FormField label={t("donors.group", lang)} htmlFor="donor-group-filter">
            <Select
              id="donor-group-filter"
              className="min-h-12"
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
            </Select>
          </FormField>
          <FormField label={t("donors.district", lang)} htmlFor="donor-district-filter">
            <Select
              id="donor-district-filter"
              className="min-h-12"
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
            </Select>
          </FormField>
          <FormField label={t("donors.upazila", lang)} htmlFor="donor-upazila-filter">
            <Select
              id="donor-upazila-filter"
              className="min-h-12"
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
            </Select>
          </FormField>
        </div>

        <div className="mt-4">
          <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl bg-surface-2 px-3 py-2">
            <input
              type="checkbox"
              checked={availableOnly}
              onChange={(event) => {
                setAvailableOnly(event.target.checked);
                setPage(1);
              }}
              className="h-5 w-5 shrink-0 accent-blood-600"
            />
            <span className="text-sm font-semibold text-ink">{tx("Available donors only")}</span>
            <span className="text-xs text-ink-3">{tx("Donors who marked themselves ready to donate")}</span>
          </label>
          {(nearDistrict || nearUpazila) && (
            <p className="mt-2 text-xs leading-5 text-ink-3">
              {tx("Closest donors first within each group (approximate area only — no exact location is stored or shown).")}
            </p>
          )}
        </div>

        <CardBody className="mt-5 border-t border-line pt-4">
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
        </CardBody>
        </div>
        </Card>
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

      <Reveal className="mt-5">
        <Callout tone="brand" title={tx("দাতার গোপনীয়তা")}>
          {tx("প্রকাশ্য তালিকায় ফোন নম্বর দেখা যায় না। লগইন ছাড়াই নম্বরের অনুরোধ পাঠান; মনোনীত দায়িত্বশীল অফলাইনে যাচাই করে অনুমোদন দিলে ব্যক্তিগত লিংকে নম্বর দেখা যাবে।")}
        </Callout>
      </Reveal>


      {contactRequestDonor && (
        <DonorPhoneRequestDialog
          donor={contactRequestDonor}
          onClose={() => setContactRequestDonor(null)}
        />
      )}
    </div>
  );
}
