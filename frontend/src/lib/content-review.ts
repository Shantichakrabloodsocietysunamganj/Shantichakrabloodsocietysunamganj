export type ContentReview = {
  author: string | null;
  reviewer: string | null;
  reviewedOn: string | null;
  reviewDue: string | null;
  sources: readonly string[];
};
export type ReviewState = "pending" | "current" | "due";
function dateOnly(value: string | null): number | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = new Date(value + "T00:00:00Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0,10) === value ? parsed.getTime() : null;
}
export function publicSourceUrl(value: string): boolean {
  try { const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password && !url.search && !url.hash; } catch { return false; }
}
/** Status of recorded editorial evidence, not an automatic factual/clinical certification. */
export function contentReviewState(review: ContentReview, now = new Date()): ReviewState {
  const reviewed = dateOnly(review.reviewedOn), due = dateOnly(review.reviewDue);
  if (!review.author?.trim() || !review.reviewer?.trim() || reviewed === null || due === null || due <= reviewed || reviewed > now.getTime() || !review.sources.length || !review.sources.every(publicSourceUrl)) return "pending";
  return due <= now.getTime() ? "due" : "current";
}
export const CONTENT_REVIEWS = {
  guide: { author:null, reviewer:null, reviewedOn:null, reviewDue:null, sources:[] },
  eligibility: { author:null, reviewer:null, reviewedOn:null, reviewDue:null, sources:[] },
  faq: { author:null, reviewer:null, reviewedOn:null, reviewDue:null, sources:[] },
  privacy: { author:null, reviewer:null, reviewedOn:null, reviewDue:null, sources:[] },
  terms: { author:null, reviewer:null, reviewedOn:null, reviewDue:null, sources:[] },
} satisfies Record<string, ContentReview>;
