"use client";

// যোগ্যতা যাচাইয়ের ফলাফল স্ক্রিন — স্ট্যাটাস কার্ড, কারণ/পরামর্শের তালিকা ও
// পরবর্তী ধাপের বোতাম। components/EligibilityChecker.tsx থেকে আলাদা করা।
import Link from "next/link";
import { bnDate, num } from "@/lib/format";
import Reveal from "@/components/Reveal";
import { Card, CardBody } from "@/components/ui/Card";
import { Callout } from "@/components/ui/Callout";
import { Badge } from "@/components/ui/Badge";

type Verdict = {
  status: "eligible" | "wait" | "doctor" | "ineligible";
  title: string;
  reasons: string[];
  notes: string[];
  eligibleFrom?: Date | null;
  daysLeft?: number;
};

type Props = {
  verdict: Verdict;
  lang: "bn" | "en";
  tx: (text: string) => string;
  onReset: () => void;
};

export default function VerdictView({ verdict, lang, tx, onReset }: Props) {
  const styles = {
    eligible: "border-success-200 bg-success-50 dark:bg-success-950",
    wait: "border-amber-200 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-950/60",
    doctor: "border-blue-200 bg-blue-50 dark:border-blue-500/30 dark:bg-blue-950/60",
    ineligible: "border-line bg-surface-2",
  } as const;
  const tone =
    verdict.status === "eligible"
      ? "success"
      : verdict.status === "wait"
        ? "warning"
        : verdict.status === "doctor"
          ? "brand"
          : "neutral";

  return (
    <div className="mx-auto max-w-2xl">
      <Reveal variant="scale">
      <Card className={`border-2 p-8 text-center ${styles[verdict.status]}`}>
        <CardBody>
        <Badge tone={tone} dot className="mx-auto mb-3">
          {verdict.status}
        </Badge>
        <h2 className="font-display text-2xl font-extrabold text-ink">
          {verdict.title}
        </h2>

        {verdict.eligibleFrom && (
          <div className="mx-auto mt-5 inline-block rounded-2xl bg-surface px-6 py-4 shadow-sm ring-1 ring-amber-200">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-3">
              {tx("আনুমানিক তারিখ — এটি চিকিৎসাগত ছাড়পত্র নয়")}
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold text-brand">
              {bnDate(verdict.eligibleFrom, lang)}
            </p>
            {typeof verdict.daysLeft === "number" && (
              <p className="mt-1 text-sm font-semibold text-blood">
                {tx("আর মাত্র")} {num(verdict.daysLeft, lang)}{" "}
                {tx("দিন বাকি ⏳")}
              </p>
            )}
          </div>
        )}

        {verdict.reasons.length > 0 && (
          <ul className="mx-auto mt-6 max-w-md space-y-2 text-left">
            {verdict.reasons.map((r, i) => (
              <li
                key={i}
                className="flex gap-2 rounded-xl bg-surface p-3 text-sm leading-relaxed text-ink ring-1 ring-black/5"
              >
                <span className="shrink-0">•</span>
                <span>{r}</span>
              </li>
            ))}
          </ul>
        )}

        {verdict.notes.length > 0 && (
          <ul className="mx-auto mt-3 max-w-md space-y-2 text-left">
            {verdict.notes.map((n, i) => (
              <li
                key={i}
                className="flex gap-2 rounded-xl bg-surface p-3 text-sm leading-relaxed text-ink ring-1 ring-black/5"
              >
                <span className="shrink-0">ℹ️</span>
                <span>{n}</span>
              </li>
            ))}
          </ul>
        )}

        {verdict.status === "eligible" && (
          <div className="mx-auto mt-6 max-w-md rounded-xl bg-surface p-4 text-left text-sm leading-relaxed text-ink ring-1 ring-black/5">
            <p className="font-semibold">
              {tx("🩸 রক্তদানের আগে মনে রাখুন:")}
            </p>
            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-ink">
              <li>{tx("আগের রাতে পর্যাপ্ত ঘুম ও হালকা বেলা খাবার খান")}</li>
              <li>{tx("পর্যাপ্ত পানি পান করুন, খালি পেটে যাবেন না")}</li>
              <li>
                {tx(
                  "পরিচয়পত্র (জাতীয় পরিচয়পত্র/বহনযোগ্য আইডি) সঙ্গে রাখুন",
                )}
              </li>
            </ul>
          </div>
        )}

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          {verdict.status === "eligible" && (
            <>
              <Link href="/become-donor" className="btn-primary">
                {tx("রক্তদাতা হিসেবে নিবন্ধন করুন →")}
              </Link>
              <Link href="/donors" className="btn-outline">
                {tx("দাতারা যেমন করছেন দেখুন")}
              </Link>
            </>
          )}
          {verdict.status === "wait" && verdict.eligibleFrom && (
            <Link href="/become-donor" className="btn-primary">
              {tx("এখনই নিবন্ধন করে রাখুন →")}
            </Link>
          )}
          <button onClick={onReset} className="btn-outline">
            {tx("↻ আবার যাচাই করুন")}
          </button>
        </div>
        </CardBody>
      </Card>
      </Reveal>

      <Reveal className="mt-5">
        <Callout tone="info">
        {tx(
            "এই প্রাথমিক পরীক্ষা চিকিৎসা পরামর্শ বা ছাড়পত্র নয়; সাধারণ নিয়ম ব্যক্তির অবস্থা বা স্থানীয় নীতি পুরোপুরি ধরতে নাও পারে। চূড়ান্ত সিদ্ধান্ত রক্তদান কেন্দ্রের প্রশিক্ষিত কর্মী বা চিকিৎসক নেবেন।",
          )}
        </Callout>
      </Reveal>
    </div>
  );
}
