// =============================================================
//  ক্যাম্পেইনের অবস্থা — ওয়েবসাইটে কী দেখাবে তার একটাই হিসাব।
//
//  প্রতিষ্ঠাতার নির্দেশ (২০২৬-১২-১২): "ক্যাম্পেইন কখন হবে সেটা অ্যাডমিন
//  প্যানেল থেকে ঠিক করা থাকবে; ক্যাম্পেইন শুরু হলে ওয়েবসাইটে দেখাবে যে
//  ক্যাম্পেইন চলছে।"
//
//  তিনটি অবস্থা:
//    upcoming — শুরু হয়নি (কত দিন বাকি, দেখানো যায়)
//    running  — এখন চলছে (ব্যানার + বাকি সময়)
//    ended    — শেষ (কোনো ব্যানার নেই)
//  হিসাবটি সার্ভার ও ক্লায়েন্ট দুই জায়গাতেই এক — তাই আলাদা করে লেখা।
// =============================================================

export type CampaignKind = "blood_grouping" | "donation_drive" | "awareness" | "other";

export type Campaign = {
  id: string;
  title: string;
  kind: CampaignKind;
  starts_at: string;
  ends_at: string;
  venue: string | null;
  district: string | null;
  upazila: string | null;
  details: string | null;
  is_public: boolean;
  cover_url?: string | null;
  report_text?: string | null;
  report_url?: string | null;
  /** Aggregate registrations (phase21); absent pre-migration. */
  participant_count?: number;
};

export type CampaignState = "upcoming" | "running" | "ended";

export const CAMPAIGN_KIND_BN: Record<CampaignKind, string> = {
  blood_grouping: "রক্তের গ্রুপ নির্ণয়",
  donation_drive: "রক্তদান শিবির",
  awareness: "সচেতনতামূলক কর্মসূচি",
  other: "ক্যাম্পেইন",
};

/** এখন কোনো ক্যাম্পেইন চলছে? (সবচেয়ে আগে শেষ হবে এমনটি আগে) */
export function stateOf(campaign: Campaign, now: Date = new Date()): CampaignState {
  const start = new Date(campaign.starts_at).getTime();
  const end = new Date(campaign.ends_at).getTime();
  const t = now.getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end)) return "ended";
  if (t < start) return "upcoming";
  if (t >= end) return "ended";
  return "running";
}

export function runningCampaigns(campaigns: Campaign[], now: Date = new Date()): Campaign[] {
  return campaigns
    .filter((c) => stateOf(c, now) === "running")
    .sort((a, b) => new Date(a.ends_at).getTime() - new Date(b.ends_at).getTime());
}

export function upcomingCampaigns(campaigns: Campaign[], now: Date = new Date()): Campaign[] {
  return campaigns
    .filter((c) => stateOf(c, now) === "upcoming")
    .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());
}

/**
 * "৩ ঘণ্টা বাকি" ধরনের লেখা — দিন/ঘণ্টা/মিনিট, বড় একক আগে।
 * শেষ হয়ে গেলে খালি স্ট্রিং।
 */
export function timeLeftLabel(to: string, now: Date = new Date(), lang: "bn" | "en" = "bn"): string {
  const ms = new Date(to).getTime() - now.getTime();
  if (!Number.isFinite(ms) || ms <= 0) return "";

  const minutes = Math.floor(ms / 60000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;

  const bn = (n: number) => n.toLocaleString("bn-BD");
  const en = (n: number) => String(n);

  if (lang === "en") {
    const parts: string[] = [];
    if (days) parts.push(`${en(days)}d`);
    if (hours) parts.push(`${en(hours)}h`);
    if (!days && mins) parts.push(`${en(mins)}m`);
    if (!parts.length) parts.push("under 1m");
    return `${parts.join(" ")} left`;
  }

  const parts: string[] = [];
  if (days) parts.push(`${bn(days)} দিন`);
  if (hours) parts.push(`${bn(hours)} ঘণ্টা`);
  if (!days && mins) parts.push(`${bn(mins)} মিনিট`);
  if (!parts.length) parts.push("১ মিনিটেরও কম");
  return `${parts.join(" ")} বাকি`;
}
