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
import DonorResults, { bloodGroupHeadingId } from "./DonorResults";
import BloodGroupOverview from "@/components/donors/BloodGroupOverview";
import { emptyOverview, totalOf, toOverview, type OverviewMap } from "@/components/donors/BloodGroupOverview";
import Reveal from "@/components/Reveal";
import { t } from "@/lib/i18n";
import { useLang, useTr } from "@/lib/useLang";
import { numLocaleOf } from "@/lib/format";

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
  const [resultCount, setResultCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  // Public aggregate counts only; donor query below reads the privacy-safe view.
  const [overview, setOverview] = useState<OverviewMap>(emptyOverview);

  // Phone access stays governed by the existing role + scoped permission checks.
  const [canContact, setCanContact] = useState(false);
  const [permissionResolved, setPermissionResolved] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const loadCounts = async () => {
      try {
        // এক কলে মোট + প্রস্তুত + প্রকাশ্য — তিন ধরনের সংখ্যা।
        const { data, error } = await supabase.rpc("get_donor_group_overview");
        if (cancelled) return;
        if (error) {
          // পুরোনো RPC fallback — মাইগ্রেশন প্রয়োগের আগেও পেজ কাজ করবে।
          // সংখ্যা কার্ড ব্যর্থ হলেও নিচের দাতা-অনুসন্ধান পুরোপুরি কাজ করে,
          // এবং ফলাফল অংশই ত্রুটি/retry দেখায়।
          const { data: legacy } = await supabase.rpc("get_blood_group_counts");
          if (!cancelled) {
            setOverview(
              toOverview(
                ((legacy as { blood_group: string; donor_count: number | string }[] | null) ?? []).map(
                  (row) => ({
                    blood_group: row.blood_group,
                    total_count: Number(row.donor_count) || 0,
                    available_count: Number(row.donor_count) || 0,
                    public_count: 0,
                  }),
                ),
              ),
            );
          }
        } else {
          setOverview(toOverview(data as Parameters<typeof toOverview>[0]));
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

  const totals = useMemo(() => totalOf(overview), [overview]);
  const publicListingCount = totals.publicCount;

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

      <div className="mt-7">
        <BloodGroupOverview
          overview={overview}
          activeGroup={group}
          onSelectGroup={(next) => {
            setGroup(next);
            setPage(1);
          }}
        />
      </div>

      {/* সম্মতি campaign — শুধু পদাধিকারীদের কাছে; কে সম্মতি দেননি তা দেখিয়ে
          এক ক্লিকে bulk চালু করার সুযোগ, ফলে তালিকা বাস্তবে ভরে ওঠে। */}
      {permissionResolved && canContact && publicListingCount < totals.total && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-warning-200 bg-warning-50 p-4 dark:border-warning-500/30 dark:bg-warning-500/10">
          <p className="text-sm leading-6 text-ink-2">
            <span className="font-bold text-ink">
              {totals.total - publicListingCount} {tx("জন দাতা এখনো প্রকাশ্য তালিকায় আসেননি")}
            </span>{" "}
            {tx(
              "সম্মতি ছাড়া তাঁদের নাম দেখানো হয় না — তবে গ্রুপভিত্তিক সংখ্যায় তাঁরা আছেন।",
            )}
          </p>
          <Link
            href="/dashboard/donors/consent"
            className="btn-primary btn-sm min-h-11 shrink-0"
          >
            {tx("সম্মতি পরিচালনা করুন")}
          </Link>
        </div>
      )}

      <section
        className="border border-line bg-surface shadow-xs mt-7 rounded-2xl p-4 shadow-sm sm:p-6"
        aria-label={tx("রক্তদাতা ফিল্টার")}
      >
        <div className="mb-4 flex items-center gap-2 text-sm font-bold text-ink">
          <SlidersHorizontal
            className="h-4 w-4 text-brand"
            aria-hidden="true"
          />
          {tx("খোঁজ আরও নির্দিষ্ট করুন")}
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
              : `${resultCount.toLocaleString(locale)} ${tx(
                  resultCount === 1 ? "donor found" : "donors found",
                )}`}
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
      </section>

      {permissionResolved && !canContact && (
        <aside
          className="mt-5 flex items-start gap-3 rounded-2xl border border-brand-100 bg-tint/70 p-4"
          aria-label={tx("দাতার গোপনীয়তা")}
        >
          <LockKeyhole
            className="mt-0.5 h-5 w-5 shrink-0 text-brand"
            aria-hidden="true"
          />
          <p className="text-sm leading-6 text-ink-2">
            {tx("দাতাদের ফোন নম্বর সুরক্ষিত। প্রয়োজনীয় সংগঠন-অনুমতি থাকলেই যোগাযোগের তথ্য দেখা যায়।")}{" "}
            <Link
              href="/request-blood"
              className="font-bold text-brand underline underline-offset-2"
            >
              {tx("রক্তের প্রয়োজন? অনুরোধ করুন।")}
            </Link>
          </p>
        </aside>
      )}

      <DonorResults
        donors={donors}
        grouped={grouped}
        loading={loading}
        error={error}
        hasFilter={hasFilter}
        canContact={canContact}
        lang={lang}
        page={page}
        pageCount={pageCount}
        resultCount={resultCount}
        pageSize={PAGE_SIZE}
        onRetry={() => void fetchDonors()}
        onClearFilters={clearFilters}
        onPageChange={setPage}
      />
    </div>
  );
}
