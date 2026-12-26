// =============================================================
//  /requests ও /blood-seekers — ফিল্টার URL-এ রাখার এক জায়গার নিয়ম।
//
//  কেন: ফোনে ফিল্টার করে তালিকা শেয়ার করলে বা বিস্তারিত দেখে
//  ব্যাক করলে আগে ফিল্টার হারিয়ে যেত। এখন URL-ই সত্য; অজানা/ভুল মান
//  বাদ দেওয়া হয়, তাই হাতে লেখা লিংকও নিরাপদ।
// =============================================================

import { BLOOD_GROUPS, DISTRICTS, upazilasOf } from "@/data/constants";

export type RequestDirectoryFilters = {
  group: string;
  district: string;
  upazila: string;
  q: string;
  urgent: boolean;
  /** সম্পন্ন/বাতিল অনুরোধও দেখাবে কি না — শুধু /blood-seekers-এ ব্যবহৃত */
  open: boolean;
  page: number;
};

const MAX_QUERY_LENGTH = 80;
const MAX_PAGE = 10000;

type ParamSource = { get(name: string): string | null };

function cleanText(value: string | null): string {
  if (!value) return "";
  return value
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_QUERY_LENGTH);
}

/** রক্তের গ্রুপ, জেলা ও উপজেলা — শুধু তালিকায় থাকা মান গ্রহণ করা হয়। */
function validGroup(value: string | null): string {
  const candidate = (value ?? "").trim().toUpperCase();
  return (BLOOD_GROUPS as readonly string[]).includes(candidate) ? candidate : "";
}

function validDistrict(value: string | null): string {
  const candidate = (value ?? "").trim();
  return (DISTRICTS as readonly string[]).includes(candidate) ? candidate : "";
}

function validUpazila(district: string, value: string | null): string {
  const candidate = (value ?? "").trim();
  if (!district || !candidate) return "";
  return upazilasOf(district).includes(candidate) ? candidate : "";
}

function validPage(value: string | null): number {
  const parsed = Number.parseInt(value ?? "1", 10);
  if (!Number.isFinite(parsed) || parsed < 1) return 1;
  return Math.min(MAX_PAGE, parsed);
}

export type SearchParamsRecord = Record<string, string | string[] | undefined>;

/**
 * সার্ভার পেজের `searchParams` থেকে ফিল্টার — Next 15-এ এটি Promise,
 * তাই পেজে await করে পাঠানো হয়। প্রথম HTML-ই সঠিক ফিল্টারে আসে,
 * ব্যবহারকারী "লোড হচ্ছে" স্ক্রিন দেখেন না।
 */
export function filtersFromSearchParams(
  record: SearchParamsRecord,
  options: { allowOpen?: boolean } = {},
): RequestDirectoryFilters {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(record)) {
    if (typeof value === "string") params.set(key, value);
    else if (Array.isArray(value) && typeof value[0] === "string") params.set(key, value[0]);
  }
  return readRequestFilters(params, options);
}

export function readRequestFilters(
  params: ParamSource,
  options: { allowOpen?: boolean } = {},
): RequestDirectoryFilters {
  const district = validDistrict(params.get("district"));
  return {
    group: validGroup(params.get("group")),
    district,
    upazila: validUpazila(district, params.get("upazila")),
    q: cleanText(params.get("q")),
    urgent: params.get("urgent") === "1",
    open: options.allowOpen === true && params.get("open") === "1",
    page: validPage(params.get("page")),
  };
}

/**
 * স্থির ক্রমে query string — একই ফিল্টারে সবসময় একই লিংক।
 * খালি/ডিফল্ট মান বাদ যায়, তাই `/requests` পরিষ্কার থাকে।
 */
export function requestFilterQuery(
  filters: RequestDirectoryFilters,
  options: { allowOpen?: boolean } = {},
): string {
  const params = new URLSearchParams();
  if (filters.group) params.set("group", filters.group);
  if (filters.district) params.set("district", filters.district);
  if (filters.upazila) params.set("upazila", filters.upazila);
  if (filters.q) params.set("q", filters.q);
  if (filters.urgent) params.set("urgent", "1");
  if (options.allowOpen === true && filters.open) params.set("open", "1");
  if (filters.page > 1) params.set("page", String(filters.page));
  return params.toString();
}

/** বর্তমান URL-এ লেখা শেষ; history বাড়ে না। */
export function replaceFilterQuery(pathname: string, query: string): void {
  if (typeof window === "undefined") return;
  const target = query ? `${pathname}?${query}` : pathname;
  if (`${window.location.pathname}${window.location.search}` === target) return;
  window.history.replaceState(null, "", target);
}
