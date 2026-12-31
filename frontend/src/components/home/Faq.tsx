"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { useTr } from "@/lib/useLang";
import { SearchField } from "@/components/ui/SearchField";

const DEFAULT_FAQS = [
  {
    question: "রক্তদাতা হিসেবে নিবন্ধন করতে কী লাগে?",
    answer:
      "নাম, রক্তের গ্রুপ, জেলা ও উপজেলা আর একটি ফোন নম্বর — এই চারটি তথ্যই যথেষ্ট। আপনি নিজেই বেছে নেবেন আপনার তথ্য প্রকাশ্য তালিকায় দেখা যাবে কি না; ফোন নম্বর সেখানে কখনো দেখানো হয় না।",
  },
  {
    question: "রক্ত দিতে বয়সের সীমা কত?",
    answer:
      "রক্তদানের যোগ্যতা নির্ভর করে আপনার স্বাস্থ্য, স্থানীয় নিয়ম ও রক্তকেন্দ্রের পরীক্ষার ওপর। এই সাইট যোগ্যতা ঠিক করে না; রক্ত দেওয়ার আগে রক্তকেন্দ্র বা চিকিৎসকের সঙ্গে কথা বলুন।",
  },
  {
    question: "কতদিন পর পর রক্ত দেওয়া যায়?",
    answer:
      "পরবর্তী দানের উপযুক্ত সময় ব্যক্তির স্বাস্থ্য ও রক্তকেন্দ্রের নীতির ওপর নির্ভর করে। শেষ দানের তারিখসহ রক্তকেন্দ্র বা চিকিৎসকের কাছ থেকে পরামর্শ নিন; এখানে নির্দিষ্ট বিরতির নির্দেশনা দেওয়া হচ্ছে না।",
  },
  {
    question: "জরুরি রক্ত লাগলে কীভাবে অনুরোধ করব?",
    answer:
      "'রক্ত লাগবে?' পেজে শুধু প্রয়োজনীয় তথ্য দিয়ে অনুরোধ জমা দিন; অনুরোধের কিছু তথ্য প্রকাশ্য তালিকায় দেখা যেতে পারে। সাড়া নিশ্চিত নয়—জরুরি অবস্থায় হাসপাতাল বা ব্লাড ব্যাংকের সঙ্গে সরাসরি যোগাযোগ করুন।",
  },
  {
    question: "আমার তথ্য কি নিরাপদ?",
    answer:
      "এই FAQ থেকে তথ্যের নিরাপত্তা যাচাই করা যায় না। কী তথ্য সংগ্রহ ও ব্যবহার হয় জানতে গোপনীয়তা নীতি পড়ুন এবং ফর্মে প্রয়োজনের অতিরিক্ত বা সংবেদনশীল তথ্য দেবেন না।",
  },
  {
    question: "এই পরিষেবা কি ফ্রি?",
    answer:
      "হ্যাঁ, সম্পূর্ণ ফ্রি। রক্তদাতা খোঁজা বা রক্তের অনুরোধ জানানোর জন্য কোনো টাকা লাগে না। কেউ টাকা চাইলে আমাদের জানান।",
  },
];

/**
 * `headingLevel` — কুইজের প্রশ্নের শিরোনাম কোন স্তরে থাকবে। হোমপেজে সেকশনের
 * ভেতরে বসে (h2-এর পরে), তাই ডিফল্ট h3; `/faq`-এ পেজের h1-এর নিচে সরাসরি
 * বসে, তাই h2 পাঠানো হয় — নাহলে h1 → h3 স্তর লাফ দেয়।
 */
export default function Faq({
  items,
  headingLevel: Heading = "h3",
  limit,
  moreHref,
}: {
  items?: { question: string; answer: string }[];
  headingLevel?: "h2" | "h3";
  /**
   * হোমপেজে সব প্রশ্ন নয় — প্রথম কয়েকটি। বাকিগুলো `/faq`-এ।
   * (ধাপ ১১-এর হোম-পরিচ্ছন্নতা: লম্বা কুইজ পৃষ্ঠাকে ভারী করছিল।)
   */
  limit?: number;
  moreHref?: string;
}) {
  const { t: tx, lang } = useTr();
  const [open, setOpen] = useState<number | null>(0);
  const all = items && items.length > 0 ? items : DEFAULT_FAQS;
  const faqs = limit ? all.slice(0, limit) : all;
  const hidden = all.length - faqs.length;
  // Phase 3 (PLAN-2026-12-31 §৫.৯): পূর্ণ FAQ পেজে সার্চ — হোমের সংক্ষিপ্ত
  // তালিকায় (limit) নয়। মিল খোঁজা হয় দেখানো লেখা (অনুবাদসহ) দুটোতেই।
  const [query, setQuery] = useState("");
  const normalizedQuery = query.trim().toLowerCase();
  const visible = normalizedQuery
    ? faqs.filter(
        (item) =>
          `${tx(item.question)} ${tx(item.answer)}`
            .toLowerCase()
            .includes(normalizedQuery) ||
          `${item.question} ${item.answer}`
            .toLowerCase()
            .includes(normalizedQuery),
      )
    : faqs;

  return (
    <div className="mx-auto max-w-3xl">
      {!limit && (
        <SearchField
          id="faq-search"
          className="mb-4"
          value={query}
          onChange={(value) => {
            setQuery(value);
            setOpen(0);
          }}
          placeholder={tx("প্রশ্ন খুঁজুন")}
          ariaLabel={tx("প্রশ্ন খুঁজুন")}
        />
      )}
      {!limit && normalizedQuery && visible.length === 0 ? (
        <p
          role="status"
          className="rounded-2xl border border-line bg-surface px-4 py-6 text-center text-ui-base font-semibold text-ink"
        >
          {tx("কোনো প্রশ্ন মিলল না — অন্য শব্দে চেষ্টা করুন")}
        </p>
      ) : (
      <div className="list-card row-divide">
        {visible.map((item, i) => {
          const expanded = open === i;
          const panelId = `faq-panel-${i}`;
          const buttonId = `faq-button-${i}`;

          return (
            <div key={i}>
              <Heading>
                <button
                  id={buttonId}
                  type="button"
                  aria-expanded={expanded}
                  aria-controls={panelId}
                  onClick={() => setOpen(expanded ? null : i)}
                  className="flex min-h-14 w-full items-center justify-between gap-4 px-4 py-3.5 text-left transition-colors hover:bg-surface-2"
                >
                  <span className="text-ui-base font-semibold text-ink">{tx(item.question)}</span>
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-2 text-brand"
                    aria-hidden="true"
                  >
                    <Plus
                      className={`h-4 w-4 transition-transform duration-300 ease-out-expo ${expanded ? "rotate-45" : ""}`}
                      strokeWidth={2.4}
                    />
                  </span>
                </button>
              </Heading>
              <div
                id={panelId}
                role="region"
                aria-labelledby={buttonId}
                hidden={!expanded}
                className="px-4 pb-4 text-ui-sm leading-relaxed text-ink-2"
              >
                {tx(item.answer)}
              </div>
            </div>
          );
        })}
      </div>
      )}
      {limit && hidden > 0 && moreHref && (
        <Link
          href={moreHref}
          className="mt-4 inline-flex items-center gap-1.5 text-ui-sm font-bold text-brand"
        >
          {lang === "en"
            ? `All ${all.length} questions`
            : `সব ${all.length.toLocaleString("bn-BD")}টি প্রশ্ন`}
          <span aria-hidden="true">→</span>
        </Link>
      )}
      <p role="note" className="mt-4 rounded-xl bg-surface-2 p-4 text-xs leading-relaxed text-ink-3">
        {lang === "en"
          ? "FAQ answers are general and may be outdated. For medical or eligibility questions, confirm current guidance with a hospital, blood bank or qualified health professional."
          : "FAQ-এর উত্তর সাধারণ তথ্য এবং পুরোনো হতে পারে। চিকিৎসা বা যোগ্যতা-সংক্রান্ত প্রশ্নে হাসপাতাল, ব্লাড ব্যাংক বা যোগ্য স্বাস্থ্যকর্মীর কাছ থেকে বর্তমান নির্দেশনা নিশ্চিত করুন।"}
      </p>
    </div>
  );
}
