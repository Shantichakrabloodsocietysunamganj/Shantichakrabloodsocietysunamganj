import { HeartHandshake, Lock, ShieldCheck } from "lucide-react";
import type { Lang } from "@/lib/i18n";

/**
 * TrustStrip — "কেন এই সংগঠন" সংকেত (৩টি এক লাইনের বিশ্বাস-কারণ)।
 * হোম হিরো, সেবা হাব, ডোনেট পেজ — সবখানে একই রকম।
 * প্রতিটি আইটেম ছোট, স্ক্যানযোগ্য; মোবাইলে wrap, ডেস্কটপে এক লাইন।
 */
const ITEMS = [
  {
    icon: ShieldCheck,
    bn: "নিবন্ধিত স্বেচ্ছাসেবী সংগঠন",
    en: "Registered volunteer society",
    tone: "text-success",
  },
  {
    icon: Lock,
    bn: "ফোন নম্বর কখনো প্রকাশ্যে নয়",
    en: "Phone numbers never public",
    tone: "text-brand",
  },
  {
    icon: HeartHandshake,
    bn: "সম্পূর্ণ বিনামূল্যে সেবা",
    en: "Always free of charge",
    tone: "text-blood",
  },
] as const;

export default function TrustStrip({
  lang,
  className = "",
}: {
  lang: Lang;
  className?: string;
}) {
  return (
    <ul
      className={`flex flex-wrap items-center justify-center gap-x-5 gap-y-2 ${className}`}
    >
      {ITEMS.map(({ icon: Icon, bn, en, tone }) => (
        <li
          key={bn}
          className="inline-flex items-center gap-1.5 text-ui-xs font-medium text-ink-2"
        >
          <Icon className={`h-4 w-4 ${tone}`} aria-hidden="true" />
          {lang === "en" ? en : bn}
        </li>
      ))}
    </ul>
  );
}
