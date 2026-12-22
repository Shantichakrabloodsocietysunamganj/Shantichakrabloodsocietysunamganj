import type { Lang } from "@/lib/i18n";
import { CONTENT_REVIEWS, contentReviewState, type ContentReview } from "@/lib/content-review";

export default function ContentReviewNotice({ page, lang }: { page: keyof typeof CONTENT_REVIEWS; lang: Lang }) {
  const en = lang === "en";
  const review: ContentReview = CONTENT_REVIEWS[page];
  const state = contentReviewState(review);
  return <details className="mx-auto my-6 max-w-3xl rounded-xl border border-line bg-surface p-4 text-sm">
    <summary className="min-h-11 cursor-pointer font-semibold text-ink">{en ? "Sources and editorial review" : "উৎস ও সম্পাদনা পর্যালোচনা"}</summary>
    <p className="mt-3 text-ink-2">{state === "pending" ? (en ? "An approved author, reviewer, source list and review dates have not yet been published for this page. Do not treat this page as professionally verified advice." : "এই পাতার অনুমোদিত লেখক, পর্যালোচক, উৎসতালিকা ও পর্যালোচনার তারিখ এখনো প্রকাশিত হয়নি। এটিকে পেশাগতভাবে যাচাইকৃত পরামর্শ ধরে নেবেন না।") : state === "due" ? (en ? "Recorded editorial review is due for renewal." : "নথিভুক্ত সম্পাদনা পর্যালোচনা নবায়নের সময় হয়েছে।") : (en ? "Editorial review information is recorded below. This does not certify medical eligibility or legal advice." : "সম্পাদনা পর্যালোচনার তথ্য নিচে আছে। এটি চিকিৎসাগত যোগ্যতা বা আইনি পরামর্শের সনদ নয়।")}</p>
    {state !== "pending" && <><dl className="mt-3 grid grid-cols-2 gap-2"><dt>{en ? "Author" : "লেখক"}</dt><dd>{review.author}</dd><dt>{en ? "Reviewer" : "পর্যালোচক"}</dt><dd>{review.reviewer}</dd><dt>{en ? "Reviewed" : "পর্যালোচনার তারিখ"}</dt><dd>{review.reviewedOn}</dd><dt>{en ? "Review due" : "পুনঃপর্যালোচনা"}</dt><dd>{review.reviewDue}</dd></dl><ul className="mt-3 list-inside list-disc">{review.sources.map(source => <li key={source}><a href={source} rel="noreferrer" className="break-all text-brand underline">{source}</a></li>)}</ul></>}
    <p className="mt-3 text-ink-2">{en ? "For health decisions, consult the donation centre or a qualified health professional. For policy questions, contact the organization; do not send medical records through public messages." : "স্বাস্থ্যসংক্রান্ত সিদ্ধান্তে রক্তদান কেন্দ্র বা যোগ্য স্বাস্থ্যকর্মীর নির্দেশনা নিন। নীতিসংক্রান্ত প্রশ্ন সংগঠনকে জানান; প্রকাশ্য বার্তায় চিকিৎসার নথি পাঠাবেন না।"}</p>
  </details>;
}
