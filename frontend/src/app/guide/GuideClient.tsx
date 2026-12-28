"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ELIGIBLE_DAYS, getEligibility } from "@/lib/donation";
import { fmtDateOnly } from "@/lib/date";
import { num, localeOf } from "@/lib/format";
import { useTr } from "@/lib/useLang";
import Reveal from "@/components/Reveal";
import FilterBar, { FilterChip } from "@/components/ui/FilterBar";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Callout } from "@/components/ui/Callout";
import { Badge } from "@/components/ui/Badge";

type Phase = "before" | "during" | "after";

type CheckItem = { id: string; phase: Phase; bn: string; en: string };

const CHECKLIST: CheckItem[] = [
  {
    id: "sleep",
    phase: "before",
    bn: "রক্তদান কেন্দ্রের কাছ থেকে প্রস্তুতির নির্দেশনা জেনে নিন",
    en: "Ask the donation centre about preparation guidance",
  },
  {
    id: "meal",
    phase: "before",
    bn: "খাবার ও পানীয় সম্পর্কে কেন্দ্রের নির্দেশনা অনুসরণ করুন",
    en: "Follow the centre's guidance about food and fluids",
  },
  {
    id: "water",
    phase: "before",
    bn: "ওষুধ বা স্বাস্থ্য-অবস্থা সম্পর্কে কর্মীদের জানান",
    en: "Tell staff about medicines or health conditions",
  },
  {
    id: "id",
    phase: "before",
    bn: "কেন্দ্র চাইলে পরিচয়পত্র সঙ্গে রাখুন",
    en: "Bring identification if the centre requests it",
  },
  {
    id: "well",
    phase: "before",
    bn: "অসুস্থ বোধ করলে দানের আগে কেন্দ্রকে জানান",
    en: "Tell the centre before donating if you feel unwell",
  },
  {
    id: "tell",
    phase: "during",
    bn: "ওষুধ বা প্রাসঙ্গিক স্বাস্থ্য-তথ্য কর্মীদের জানান",
    en: "Tell staff about medicines or relevant health information",
  },
  {
    id: "relax",
    phase: "during",
    bn: "অস্বস্তি বা মাথা ঘোরা অনুভব করলে কর্মীকে জানান",
    en: "Tell staff if you feel uncomfortable or dizzy",
  },
  {
    id: "rest",
    phase: "after",
    bn: "দানের পর কেন্দ্রের যত্নের নির্দেশনা অনুসরণ করুন",
    en: "Follow the donation centre's aftercare instructions",
  },
  {
    id: "drink",
    phase: "after",
    bn: "পানীয় ও বিশ্রাম সম্পর্কে কর্মীদের পরামর্শ নিন",
    en: "Ask staff about fluids and rest after donation",
  },
  {
    id: "lift",
    phase: "after",
    bn: "স্বাভাবিক কাজে কখন ফিরবেন, কেন্দ্রের কাছে জেনে নিন",
    en: "Ask the centre when to resume normal activities",
  },
];

const EAT = {
  before: {
    bn: [
      "খাবার ও পানীয় সম্পর্কে রক্তদান কেন্দ্রের নির্দেশনা নিন",
      "ওষুধ বা স্বাস্থ্য-অবস্থা সম্পর্কে কর্মীদের জানান",
    ],
    en: [
      "Ask the donation centre about food and fluids",
      "Tell staff about medicines or health conditions",
    ],
  },
  after: {
    bn: [
      "কেন্দ্রের পরবর্তী যত্নের নির্দেশনা অনুসরণ করুন",
      "পানীয় ও বিশ্রাম সম্পর্কে কর্মীদের পরামর্শ নিন",
    ],
    en: [
      "Follow the centre's aftercare instructions",
      "Ask staff about fluids and rest",
    ],
  },
};

const AVOID = {
  before: {
    bn: [
      "এই তালিকাকে যোগ্যতার চূড়ান্ত সিদ্ধান্ত হিসেবে নেবেন না",
      "অসুস্থ বোধ করলে দানের আগে কেন্দ্রকে জানান",
    ],
    en: [
      "Do not use this checklist as final eligibility clearance",
      "Tell the centre before donating if you feel unwell",
    ],
  },
  after: {
    bn: [
      "সাধারণ অনলাইন পরামর্শকে ব্যক্তিগত নির্দেশনার বিকল্প ভাববেন না",
      "গুরুতর উপসর্গে জরুরি চিকিৎসা নিন",
    ],
    en: [
      "Do not treat general online advice as personal instructions",
      "Seek urgent medical care for serious symptoms",
    ],
  },
};

const STORAGE_KEY = "shantichakra:donation-checklist:v1";

export default function GuideClient() {
  const { t: tx, lang, en } = useTr();
  const [phase, setPhase] = useState<Phase>("before");
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [lastDate, setLastDate] = useState("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setDone(JSON.parse(raw));
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(done));
    } catch {
      /* ignore */
    }
  }, [done]);

  const items = CHECKLIST.filter((c) => c.phase === phase);
  const checkedCount = CHECKLIST.filter((c) => done[c.id]).length;
  const elig = useMemo(() => getEligibility(lastDate || null), [lastDate]);
  const eat =
    phase === "during" ? null : EAT[phase === "after" ? "after" : "before"];
  const avoid =
    phase === "during" ? null : AVOID[phase === "after" ? "after" : "before"];

  return (
    <div className="container-page py-12">
      <header className="mx-auto max-w-2xl text-center">
        <span className="eyebrow">{tx("রক্তদান গাইড")}</span>
        <h1 className="page-title mt-3">
          {tx("আগে, দিনে ও পরে যা জানা দরকার")}
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-ink-2">
          {tx("এই গাইড সাধারণ তথ্য; চিকিৎসা পরামর্শ বা ছাড়পত্র নয়। যোগ্যতা, বিরতি ও পরবর্তী যত্নের জন্য রক্তদান কেন্দ্র বা চিকিৎসকের নির্দেশনা অনুসরণ করুন।")}
        </p>
      </header>

      <Reveal className="mx-auto mt-8">
        <FilterBar label={tx("দানের ধাপ")}>
          {(["before", "during", "after"] as const).map((p) => (
            <FilterChip
              key={p}
              active={phase === p}
              onClick={() => setPhase(p)}
              count={CHECKLIST.filter((c) => c.phase === p).length}
            >
              {p === "before"
                ? tx("আগে")
                : p === "during"
                  ? tx("দিনে")
                  : tx("পরে")}
            </FilterChip>
          ))}
        </FilterBar>
      </Reveal>

      <div className="mt-10 grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3 space-y-6">
          <section className="space-y-4">
          <Reveal>
          <Card>
            <CardHeader
              title={tx("আমার চেকলিস্ট")}
              action={
                <Badge tone="brand">
                  {num(checkedCount, lang)}/{num(CHECKLIST.length, lang)}{" "}
                  {tx("সম্পন্ন")}
                </Badge>
              }
            />
            <CardBody>
            <div className="mt-4">
              <div className="flex items-center justify-between text-ui-xs font-semibold text-ink-3">
                <span>{tx("চেকলিস্ট অগ্রগতি")}</span>
                <span className="tabular-nums">
                  {num(checkedCount, lang)}/{num(CHECKLIST.length, lang)}
                </span>
              </div>
              <div
                className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-3"
                role="progressbar"
                aria-valuenow={Math.round((checkedCount / CHECKLIST.length) * 100)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={tx("চেকলিস্ট অগ্রগতি")}
              >
                <div
                  className="h-full rounded-full bg-success transition-all duration-300"
                  style={{ width: `${(checkedCount / CHECKLIST.length) * 100}%` }}
                />
              </div>
            </div>
            <ul className="mt-4 space-y-2">
              {items.map((item) => (
                <li key={item.id}>
                  <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-surface-2 p-3">
                    <input
                      type="checkbox"
                      className="mt-1 h-4 w-4 rounded border-line-strong text-brand"
                      checked={!!done[item.id]}
                      onChange={(e) =>
                        setDone((s) => ({ ...s, [item.id]: e.target.checked }))
                      }
                    />
                    <span
                      className={`text-sm leading-relaxed ${done[item.id] ? "text-ink-3 line-through" : "text-ink"}`}
                    >
                      {en ? item.en : item.bn}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap gap-2 print:hidden">
              <button
                type="button"
                className="btn-outline btn-sm text-xs"
                onClick={() => window.print()}
              >
                {tx("চেকলিস্ট প্রিন্ট করুন")}
              </button>
              <button
                type="button"
                className="btn-ghost btn-sm text-xs"
                onClick={() => setDone({})}
              >
                {tx("মুছে ফেলুন")}
              </button>
            </div>
            <p className="mt-3 text-xs text-ink-3">
              {tx("চেকলিস্টের নির্বাচন এই ব্রাউজারের local storage-এ থাকে; অন্য ব্রাউজার বা ডিভাইসে নাও থাকতে পারে। সংবেদনশীল তথ্য দেবেন না।")}
            </p>
            </CardBody>
          </Card>
          </Reveal>
          </section>

          {eat && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Reveal>
              <Card>
                <CardHeader title={tx("কেন্দ্রের পরামর্শ")} />
                <CardBody>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-ink-2">
                    {(en ? eat.en : eat.bn).map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </CardBody>
              </Card>
              </Reveal>
              <Reveal>
              <Card>
                <CardHeader title={tx("মনে রাখুন")} />
                <CardBody>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-ink-2">
                    {(en ? avoid!.en : avoid!.bn).map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </CardBody>
              </Card>
              </Reveal>
            </div>
          )}
        </div>

        <aside className="lg:col-span-2 space-y-5">
          <Reveal>
          <Card>
            <CardHeader
              title={tx("শেষ দানের পর প্রাথমিক হিসাব")}
              subtitle={tx("শেষ দানের তারিখ দিলে এই টুল ৯০ দিনের একটি সরল অনুমান দেখায়; এটি যোগ্যতা নির্ধারণ করে না।")}
            />
            <CardBody>
            <label htmlFor="guide-last-date" className="label mt-4">{tx("শেষ রক্তদানের তারিখ")}</label>
            <input
              id="guide-last-date"
              type="date"
              className="input"
              value={lastDate}
              max={new Date().toISOString().slice(0, 10)}
              onChange={(e) => setLastDate(e.target.value)}
            />
            <div className="mt-4 rounded-2xl bg-surface-2 p-4 text-center">
              {!lastDate ? (
                <p className="text-sm text-ink-2">
                  {tx(
                    "তারিখ না দিলে এই টুল সময়ের হিসাব দিতে পারে না; যোগ্যতা ঠিক করে রক্তকেন্দ্রের পরীক্ষাই।",
                  )}
                </p>
              ) : elig.eligible ? (
                <p className="font-semibold text-success">
                  {tx("এই হিসাব অনুযায়ী বিরতি পূর্ণ; রক্তকেন্দ্রে যাচাই করুন")}
                </p>
              ) : (
                <>
                  <p className="text-xs uppercase tracking-wide text-ink-3">
                    {tx("প্রাথমিক আনুমানিক তারিখ (চূড়ান্ত নয়)")}
                  </p>
                  <p className="mt-1 font-display text-2xl font-extrabold text-brand">
                    {fmtDateOnly(elig.nextEligibleDate, localeOf(lang))}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-blood">
                    {num(elig.daysRemaining, lang)} {tx("দিন বাকি")}
                  </p>
                </>
              )}
            </div>
            <p className="mt-3 text-xs text-ink-3">
              {en
                ? `This tool uses a simplified ${ELIGIBLE_DAYS}-day estimate; local rules and personal circumstances may differ. A blood service makes the final decision.`
                : `এই টুলে সবার জন্য ${num(ELIGIBLE_DAYS, lang)} দিনের সরল অনুমান ব্যবহার হয়; স্থানীয় নিয়ম ও ব্যক্তিগত অবস্থা ভিন্ন হতে পারে। চূড়ান্ত সিদ্ধান্ত রক্তকেন্দ্র নেবে।`}
            </p>
            </CardBody>
          </Card>
          </Reveal>

          <div className="flex flex-col gap-2">
            <Link href="/eligibility" className="btn-primary">
              {tx("যোগ্যতা যাচাই করুন")}
            </Link>
            <Link href="/become-donor" className="btn-outline">
              {tx("রক্তদাতা হিসেবে নিবন্ধন করুন")}
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
