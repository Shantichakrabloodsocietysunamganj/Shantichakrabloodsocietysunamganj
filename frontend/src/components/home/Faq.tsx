"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { useTr } from "@/lib/useLang";

const DEFAULT_FAQS = [
  {
    question: "রক্তদাতা হিসেবে নিবন্ধন করতে কী লাগে?",
    answer:
      "রক্তদাতা নিবন্ধন ফর্মে প্রয়োজনীয় তথ্য ও প্রকাশ্য তালিকার পছন্দ দেওয়া যায়। চালু সাইটে সম্মতি ও গোপনীয়তার ফিল্টার স্বাধীনভাবে যাচাই করা হয়নি; শুধু প্রয়োজনীয় তথ্য দিন। দাতা পাওয়া বা সাড়া নিশ্চিত নয়।",
  },
  {
    question: "রক্ত দিতে বয়সের সীমা কত?",
    answer:
      "রক্তদানের যোগ্যতা ব্যক্তির স্বাস্থ্য, স্থানীয় নীতি ও রক্তকেন্দ্রের screening-এর ওপর নির্ভর করে। এই সাইট যোগ্যতা নির্ধারণ করে না; রক্তদানের আগে রক্তকেন্দ্র বা চিকিৎসকের সঙ্গে কথা বলুন।",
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
      "এই ফর্মগুলোর জন্য কোনো ফি দেখানো হয়নি; আর্থিক সহায়তার পদ্ধতি আলাদা পৃষ্ঠায় তালিকাভুক্ত। অর্থ পাঠানোর আগে প্রাপক ও হিসাব যাচাই করুন। দাতা পাওয়া বা সাড়া নিশ্চিত নয়।",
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
}: {
  items?: { question: string; answer: string }[];
  headingLevel?: "h2" | "h3";
}) {
  const { t: tx, lang } = useTr();
  const [open, setOpen] = useState<number | null>(0);
  const faqs = items && items.length > 0 ? items : DEFAULT_FAQS;

  return (
    <div className="mx-auto max-w-3xl">
      <div className="list-card row-divide">
        {faqs.map((item, i) => {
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
      <p role="note" className="mt-4 rounded-xl bg-surface-2 p-4 text-xs leading-relaxed text-ink-3">
        {lang === "en"
          ? "FAQ answers are general and may be outdated. For medical or eligibility questions, confirm current guidance with a hospital, blood bank or qualified health professional."
          : "FAQ-এর উত্তর সাধারণ তথ্য এবং পুরোনো হতে পারে। চিকিৎসা বা যোগ্যতা-সংক্রান্ত প্রশ্নে হাসপাতাল, ব্লাড ব্যাংক বা যোগ্য স্বাস্থ্যকর্মীর কাছ থেকে বর্তমান নির্দেশনা নিশ্চিত করুন।"}
      </p>
    </div>
  );
}
