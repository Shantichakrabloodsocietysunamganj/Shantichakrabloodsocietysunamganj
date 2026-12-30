// =============================================================
//  কমিটির স্তর (tier) — এক জায়গায় নিয়ম, দুই জায়গায় ব্যবহার
//
//  কেন দরকার: `/about`-এ কনটেন্ট তিন ভাগে ভাগ হতো `category` দেখে
//  (founder / advisor / member), আর সভাপতি-সাধারণ সম্পাদক `member`-এর
//  ভেতরে `role` লেখায় লুকানো থাকতেন। `/committee` পেজের স্টেজ স্তর ধরে
//  সাজায়। নিয়ম যদি পেজ, স্টেজ আর ফলব্যাক ডেটা — তিন জায়গায় আলাদা লেখা
//  হয়, তাহলে একদিন তিন রকম ক্রম দেখাবে। তাই সব নিয়ম এখানে।
//
//  tier কলাম না থাকলে (পুরোনো রেকর্ড, বা ডেটাবেস মাইগ্রেশনের আগে) `role`
//  লেখা দেখে একই নিয়মে অনুমান করা হয় — `phase18-committee-tier.sql`-এর
//  ব্যাকফিলের হুবহু প্রতিরূপ, যাতে দুই দিকের ফল মেলে।
// =============================================================

import { t, type Lang } from "@/lib/i18n";

export const TIERS = [
  "founder",
  "advisor",
  "president",
  "secretary",
  "executive",
] as const;

export type Tier = (typeof TIERS)[number];

export type CommitteeMember = {
  id: string;
  name: string;
  role: string;
  photo_url?: string | null;
  category?: string | null;
  tier?: string | null;
  order?: number | null;
  term?: string | null;
  bio?: string | null;
  bio_en?: string | null;
  socials?: Record<string, string> | null;
  is_active?: boolean | null;
};

/** স্তরের বাংলা/ইংরেজি নাম — `t()` কী, DICT-এ আছে। */
export function tierLabelKey(tier: Tier): string {
  return `committee.tier.${tier}`;
}

/**
 * স্তরের নাম সরাসরি। `t(tierLabelKey(x))` করলে i18n-কভারেজ টেস্ট ধরতে পারে না
 * কোন কী ব্যবহৃত হচ্ছে (কী-টা রানটাইমে তৈরি হয়) — তাই এখানে প্রতিটি কী
 * আক্ষরিকভাবে লেখা।
 */
export function tierLabel(tier: Tier, lang: Lang): string {
  switch (tier) {
    case "founder":
      return t("committee.tier.founder", lang);
    case "advisor":
      return t("committee.tier.advisor", lang);
    case "president":
      return t("committee.tier.president", lang);
    case "secretary":
      return t("committee.tier.secretary", lang);
    default:
      return t("committee.tier.executive", lang);
  }
}

const isTier = (value: unknown): value is Tier =>
  typeof value === "string" && (TIERS as readonly string[]).includes(value);

/** রেকর্ড থেকে স্তর — কলাম থাকলে সেটাই, নাহলে role/category দেখে অনুমান। */
export function tierOf(member: CommitteeMember): Tier {
  if (isTier(member.tier)) return member.tier;

  const category = (member.category ?? "").toLowerCase();
  if (category === "founder") return "founder";
  if (category === "advisor") return "advisor";

  const role = member.role ?? "";
  if (role.includes("সভাপতি") && !role.includes("সহ-")) return "president";
  if (
    role.includes("সাধারণ") &&
    role.includes("সম্পাদক") &&
    !role.includes("সহ-")
  ) {
    return "secretary";
  }
  return "executive";
}

/** সক্রিয় সদস্য কি না — কলাম না থাকলে সক্রিয় ধরে নেওয়া হয়। */
export function isActive(member: CommitteeMember): boolean {
  return member.is_active !== false;
}

/** `order` ছোট আগে; সমান হলে নামের ক্রম। */
function byOrderThenName(a: CommitteeMember, b: CommitteeMember): number {
  const oa = a.order ?? 0;
  const ob = b.order ?? 0;
  if (oa !== ob) return oa - ob;
  return (a.name ?? "").localeCompare(b.name ?? "", "bn");
}

export type TierGroup = { tier: Tier; people: CommitteeMember[] };

/**
 * স্তর অনুযায়ী গ্রুপ — খালি স্তর বাদ যায় (খালি স্টেজ দেখানোর মানে নেই)।
 * ক্রম সর্বদা TIERS-এর ক্রমে: প্রতিষ্ঠাতা → উপদেষ্টা → সভাপতি → সম্পাদক →
 * কার্যকরী।
 */
export function groupByTier(list: CommitteeMember[]): TierGroup[] {
  const buckets = new Map<Tier, CommitteeMember[]>();
  for (const member of list) {
    if (!isActive(member)) continue;
    const tier = tierOf(member);
    const bucket = buckets.get(tier);
    if (bucket) bucket.push(member);
    else buckets.set(tier, [member]);
  }
  return TIERS.flatMap((tier) => {
    const people = buckets.get(tier);
    if (!people || people.length === 0) return [];
    return [{ tier, people: [...people].sort(byOrderThenName) }];
  });
}

/** পাবলিক পেজের জন্য সক্রিয় সদস্য, স্তর-ক্রমে সাজানো। */
export function orderedMembers(list: CommitteeMember[]): CommitteeMember[] {
  return groupByTier(list).flatMap((group) => group.people);
}

/** পরিচিতি — ইংরেজি পাতা হলে `bio_en` (থাকলে), নাহলে বাংলা। */
export function bioFor(
  member: CommitteeMember,
  lang: "bn" | "en",
): string | null {
  const bn = (member.bio ?? "").trim();
  const en = (member.bio_en ?? "").trim();
  if (lang === "en") return en || bn || null;
  return bn || null;
}

/**
 * ছবি না থাকলে কার্ডে দেখানোর আদ্যক্ষর।
 *
 * বাংলায় দুই অক্ষর জোড়া দিলে শব্দের মতো দেখায় ("সআ") — তাই বাংলা নামে
 * একটাই অক্ষর, লাতিন নামে দুটি (AS, RH)। মোনোগ্রামকে ভুল পড়ার সুযোগ না
 * রাখাই উদ্দেশ্য।
 */
export function initials(name: string): string {
  const words = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  const bangla = /[\u0980-\u09FF]/.test(name ?? "");
  if (bangla) return [...words[0]][0] ?? "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

/**
 * Cloudinary ঠিকানা থেকে কার্ডের মাপ — `w_480` + `f_auto,q_auto` + ৪:৫ করে
 * কাটা। অন্য ডোমেইন (বা `/images/...`) অপরিবর্তিত ফেরে, তাই এই ফাংশন কখনো
 * ছবি ভাঙে না। ডেটাবেসে সবসময় মূল URL-ই থাকে।
 */
export function cardImageUrl(url: string | null | undefined, width = 480): string {
  if (!url) return "";
  if (!url.includes("res.cloudinary.com") || !url.includes("/upload/")) {
    return url;
  }
  const [head, tail] = url.split("/upload/");
  if (!tail) return url;
  // আগে থেকেই ট্রান্সফর্ম থাকলে হাত দিই না — হাতে করা ঠিকানা ভাঙা যাবে না।
  if (/^[a-z]+_[^/]+\//.test(tail)) return url;
  return `${head}/upload/f_auto,q_auto,w_${width},c_fill,ar_4:5/${tail}`;
}

/**
 * সোশ্যাল লিংকের ধরন — ক্রমও এটাই: ফেসবুক → ইনস্টাগ্রাম → ইউটিউব → ইমেইল।
 * অ্যাডমিন যে ফিল্ড খালি রাখে, সেই আইকনই কার্ডে বসে না।
 */
export type SocialKind =
  | "facebook"
  | "instagram"
  | "youtube"
  | "tiktok"
  | "github"
  | "email";

export type SocialLink = { kind: SocialKind; href: string };

const SOCIAL_ORDER: SocialKind[] = [
  "facebook",
  "instagram",
  "youtube",
  "tiktok",
  "github",
  "email",
];

/** প্ল্যাটফর্মের মূল ঠিকানা — অ্যাডমিন শুধু হ্যান্ডেল লিখলে এটার সাথে জোড়া লাগে। */
const SOCIAL_BASE: Record<Exclude<SocialKind, "email">, string> = {
  facebook: "https://www.facebook.com/",
  instagram: "https://www.instagram.com/",
  youtube: "https://www.youtube.com/@",
  tiktok: "https://www.tiktok.com/@",
  github: "https://github.com/",
};

/**
 * অ্যাডমিন যেভাবেই লিখুক (`facebook.com/x`, `https://…`, `@handle`, `x`),
 * ঠিকানা একরকম হয়ে যাবে। `javascript:`/`data:` জাতীয় স্কিম বাদ পড়ে —
 * এই লিংক ডেটাবেস থেকে আসে, তাই খারাপ ইনপুটে ক্লিকে স্ক্রিপ্ট চলা চলবে না।
 */
export function normalizeSocialUrl(kind: SocialKind, raw: string): string | null {
  const value = (raw ?? "").trim();
  if (!value) return null;

  if (kind === "email") {
    const address = value.replace(/^mailto:/i, "").trim();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address) ? `mailto:${address}` : null;
  }

  if (/^(javascript|data|vbscript):/i.test(value)) return null;
  if (/^https?:\/\//i.test(value)) return value;

  const handle = value.replace(/^@/, "");
  if (!handle) return null;
  // ডোমেইন লেখা থাকলে (example.com/x) সোজা https জুড়ে দিই।
  if (/^[\w-]+(\.[\w-]+)+(\/|$)/.test(handle)) return `https://${handle}`;
  // শুধু হ্যান্ডেল — প্ল্যাটফর্মের নিজের ফরম্যাটে বসাই।
  return `${SOCIAL_BASE[kind]}${encodeURI(handle)}`;
}

/** কার্ডে দেখানোর মতো সব সোশ্যাল লিংক, নির্দিষ্ট ক্রমে। */
export function socialLinksFor(member: CommitteeMember): SocialLink[] {
  const socials = member.socials ?? {};
  return SOCIAL_ORDER.flatMap((kind) => {
    const href = normalizeSocialUrl(kind, socials[kind] ?? "");
    return href ? [{ kind, href }] : [];
  });
}
