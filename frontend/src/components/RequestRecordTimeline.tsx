import Link from "next/link";
import type { Lang } from "@/lib/i18n";
import { fmtDate } from "@/lib/format";
import { fmtDateOnly } from "@/lib/date";

export default function RequestRecordTimeline({ createdAt, neededDate, status, lang }: { createdAt: string; neededDate: string; status: string; lang: Lang }) {
  const en = lang === "en";
  const labels: Record<string, string> = en ? { pending:"Marked pending", approved:"Marked active", completed:"Marked completed", cancelled:"Marked cancelled" } : { pending:"অপেক্ষমাণ হিসেবে চিহ্নিত", approved:"সক্রিয় হিসেবে চিহ্নিত", completed:"সম্পন্ন হিসেবে চিহ্নিত", cancelled:"বাতিল হিসেবে চিহ্নিত" };
  return <section className="mt-6 border-t border-line pt-5" aria-label={en ? "Request record timeline" : "অনুরোধের রেকর্ড সময়রেখা"}>
    <h2 className="font-semibold text-ink">{en ? "Record timeline" : "রেকর্ডের সময়রেখা"}</h2>
    <ol className="mt-3 space-y-3 border-l-2 border-line pl-4 text-sm">
      <li><span className="block font-semibold">{en ? "Recorded submission date" : "নথিভুক্ত জমার তারিখ"}</span><span className="text-ink-2">{Number.isFinite(new Date(createdAt).getTime()) ? fmtDate(createdAt,lang) : (en ? "Date unavailable" : "তারিখ পাওয়া যায়নি")}</span></li>
      <li><span className="block font-semibold">{en ? "Requested date" : "চাওয়া তারিখ"}</span><span className="text-ink-2">{fmtDateOnly(neededDate,en ? "en-GB" : "bn-BD")}</span></li>
      <li><span className="block font-semibold">{en ? "Current site marker" : "সাইটে বর্তমান চিহ্ন"}</span><span className="text-ink-2">{labels[status] ?? (en ? "Status unavailable" : "অবস্থা পাওয়া যায়নি")}</span></li>
    </ol>
    <p className="mt-3 text-xs text-ink-3">{en ? "Status-change times and intermediate events are not available here. Dates and markers may be outdated. A completed marker does not confirm blood receipt or a patient outcome; a requested date is not an appointment." : "অবস্থা পরিবর্তনের সময় ও মধ্যবর্তী ঘটনাগুলো এখানে পাওয়া যায় না। তারিখ ও চিহ্ন পুরোনো হতে পারে। সম্পন্ন চিহ্ন রক্ত পাওয়া বা রোগীর ফলাফল নিশ্চিত করে না; চাওয়া তারিখ কোনো অ্যাপয়েন্টমেন্ট নয়।"}</p>
    <div className="mt-3 flex flex-wrap gap-3"><Link className="inline-flex min-h-11 items-center text-sm text-brand underline" href="/track">{en ? "Track another request" : "আরেকটি অনুরোধ খুঁজুন"}</Link><Link className="inline-flex min-h-11 items-center text-sm text-brand underline" href="/faq">{en ? "Questions and guidance" : "প্রশ্ন ও নির্দেশনা"}</Link></div>
  </section>;
}
