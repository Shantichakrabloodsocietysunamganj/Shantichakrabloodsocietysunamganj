"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { useTr } from "@/lib/useLang";

const DEFAULT_FAQS = [
  {
    question: "রক্তদাতা হিসেবে নিবন্ধন করতে কী লাগে?",
    answer:
      "শুধু আপনার নাম, সক্রিয় মোবাইল নম্বর, রক্তের গ্রুপ ও এলাকা প্রয়োজন। 'রক্তদাতা হোন' ফর্ম পূরণ করলেই হবে। সম্পূর্ণ ফ্রি।",
  },
  {
    question: "রক্ত দিতে বয়সের সীমা কত?",
    answer: "সাধারণত ১৮ থেকে ৬০ বছর, ওজন কমপক্ষে ৪৫ কেজি এবং সুস্থ থাকলে রক্ত দেওয়া নিরাপদ।",
  },
  {
    question: "কতদিন পর পর রক্ত দেওয়া যায়?",
    answer: "সুস্থ পুরুষ ৩ মাস এবং নারী ৪ মাস পর পর রক্ত দিতে পারেন। বছরে সর্বোচ্চ ৪ বার।",
  },
  {
    question: "জরুরি রক্ত লাগলে কীভাবে অনুরোধ করব?",
    answer:
      "'রক্ত লাগবে?' পেজে রোগীর তথ্য দিয়ে অনুরোধ পোস্ট করুন। তাৎক্ষণিকভাবে সারা সিলেটের দাতাদের কাছে তা পৌঁছে যাবে।",
  },
  {
    question: "আমার তথ্য কি নিরাপদ?",
    answer:
      "হ্যাঁ। শুধু রক্তদান সমন্বয়ের জন্য আপনার তথ্য ব্যবহৃত হয়। কেউ আপনার তথ্য মুছতে বা পরিবর্তন করতে পারবে না।",
  },
  {
    question: "এই পরিষেবা কি ফ্রি?",
    answer: "সম্পূর্ণ ফ্রি ও স্বেচ্ছাসেবী। কোনো আর্থিক লেনদেন এই প্ল্যাটফর্মে নেই।",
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
  const { t: tx } = useTr();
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
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-2 text-brand-600"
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
    </div>
  );
}
