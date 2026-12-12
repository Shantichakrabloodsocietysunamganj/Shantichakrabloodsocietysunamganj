// =====================================================================
//  শান্তি AI-এর অফলাইন উত্তর।
//
//  সার্ভারে কোনো AI provider কনফিগার না থাকলে (অথবা নেটওয়ার্ক ফেল করলে)
//  `/api/chat` ৫০১/ব্যর্থ হয়। তখন এই মডিউলটাই উত্তর দেয় — সম্পূর্ণ
//  deterministic, কোনো নেটওয়ার্ক কল নেই, তাই সহকারী কখনো "ভাঙা" দেখায় না।
//
//  আগে এটা AIAssistant.tsx-এর ভেতরে ছিল। আলাদা করার সুবিধা: একই উত্তর-নীতি
//  এখন `app/api/chat`-এর ফলব্যাকে reuse করা যায় এবং টেস্টে সরাসরি যাচাই করা যায়।
// =====================================================================

import { tr } from "@/lib/i18n";
import type { Lang } from "@/lib/i18n";
import {
  FOLLOWUPS,
  KB,
  type Entry,
  type Msg,
} from "@/components/ai/knowledge";

const GREETING =
  /^(hi|hello|hey|hii|hy|salam|salaam|assalam|namaskar|নমস্কার|হাই|সালাম|হ্যালো|হেলো|কেমন আছ)/;
const THANKS = /(ধন্যবাদ|থ্যাংকস|thank|thnx|tnx|thanks)/;

export type LocalReply = {
  msg: Msg;
  /** কোন ফলো-আপ চিপগুলো দেখাবে */
  followUp: string[];
};

/**
 * প্রশ্নের সবচেয়ে ভালো মিলে যাওয়া KB এন্ট্রি বেছে নেয়।
 * স্কোর = মিলে যাওয়া keyword-এর সংখ্যা; সমান হলে আগেরটাই থাকে।
 */
export function bestEntry(q: string): Entry | undefined {
  const t = q.toLowerCase();
  let best: { score: number; entry: Entry } | null = null;
  for (const entry of KB) {
    const score = entry.keys.reduce(
      (s, k) => (t.includes(k.toLowerCase()) ? s + 1 : s),
      0,
    );
    if (score > 0 && (!best || score > best.score)) best = { score, entry };
  }
  return best?.entry;
}

/** অফলাইন উত্তর — `lang` অনুযায়ী BF/EN, সঙ্গে সঠিক CTA ও ফলো-আপ চিপ। */
export function localReply(q: string, lang: Lang): LocalReply {
  const en = lang === "en";
  const t = q.toLowerCase();

  if (GREETING.test(t)) {
    const isSalam = /salam|salaam|assalam|সালাম/.test(t);
    const greeting = isSalam
      ? en
        ? "Wa alaikum assalam! How can I help? Do you need to request blood, find a donor, or register as a donor?"
        : "ওয়া আলাইকুমুস সালাম! কীভাবে সাহায্য করতে পারি? রক্তের অনুরোধ করতে, দাতা খুঁজতে, নাকি রক্তদাতা হিসেবে নিবন্ধন করতে চান?"
      : en
        ? "Hello! How can I help? Do you need to request blood, find a donor, or register as a donor?"
        : "হ্যালো! কীভাবে সাহায্য করতে পারি? রক্তের অনুরোধ করতে, দাতা খুঁজতে, নাকি রক্তদাতা হিসেবে নিবন্ধন করতে চান?";

    return {
      msg: {
        from: "bot",
        text: greeting,
        time: Date.now(),
      },
      followUp: FOLLOWUPS.default,
    };
  }

  if (THANKS.test(t)) {
    return {
      msg: {
        from: "bot",
        text: tr("You're welcome! Voluntary donation may support patient care; medical outcomes are not guaranteed.", lang),
        time: Date.now(),
      },
      followUp: FOLLOWUPS.default,
    };
  }

  const e = bestEntry(q);
  const msg: Msg = e
    ? {
        from: "bot",
        text: en ? e.en : e.bn,
        cta: e.cta ? { label: en ? e.cta.en : e.cta.bn, href: e.cta.href } : undefined,
        time: Date.now(),
      }
    : {
        from: "bot",
        text: tr(
          "I can help with blood requests, finding donors, registration, donations, and more. Type / for shortcuts or ask me anything!",
          lang,
        ),
        time: Date.now(),
      };

  return {
    msg,
    followUp: e?.followUp?.[0]
      ? (FOLLOWUPS[e.followUp[0]] ?? FOLLOWUPS.default)
      : FOLLOWUPS.default,
  };
}
