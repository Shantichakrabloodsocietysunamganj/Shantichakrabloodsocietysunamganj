"use client";

import { useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Sparkles } from "lucide-react";
import { BLOOD_GROUPS, BLOOD_COMPATIBILITY, BLOOD_GROUP_FACTS } from "@/data/constants";
import type { Lang } from "@/lib/i18n";

export default function CompatibilityChart({ lang = "bn" }: { lang?: Lang }) {
  const en = lang === "en";
  const [group, setGroup] = useState<string>("O-");
  const info = BLOOD_COMPATIBILITY[group];

  return (
    <div className="overflow-hidden rounded-3xl border border-line bg-surface shadow-card">
      <div className="border-b border-line p-4 sm:p-5">
        <h3 className="font-display text-ui-lg font-bold text-ink">
          {en ? "Check compatibility" : "রক্ত সামঞ্জস্যতা যাচাই"}
        </h3>
        <p className="mt-0.5 text-ui-sm text-ink-2">
          {en
            ? "Pick a group to see who can give and receive."
            : "গ্রুপ বেছে নিন — কে দিতে পারে, কে নিতে পারে।"}
        </p>
      </div>

      <div className="grid grid-cols-4 gap-2 p-4 sm:p-5">
        {BLOOD_GROUPS.map((g) => (
          <button
            key={g}
            onClick={() => setGroup(g)}
            aria-pressed={group === g}
            className={`min-h-11 rounded-xl text-ui-sm font-bold transition-all ${
              group === g
                ? "bg-brand-600 text-white shadow-glow"
                : "bg-surface-2 text-ink-2 hover:bg-surface-3 hover:text-ink"
            }`}
          >
            {g}
          </button>
        ))}
      </div>

      {(group === "O-" || group === "AB+") && (
        <div className="mx-4 mb-4 flex items-start gap-2 rounded-xl bg-warning-50 p-3 text-ui-xs font-semibold text-warning-700 sm:mx-5">
          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            {group === "O-"
              ? en
                ? "Universal donor — can give red cells to every group."
                : "সর্বজনীন দাতা (Universal Donor) — যেকোনো গ্রুপকে রক্ত দিতে পারে।"
              : en
                ? "Universal recipient — can receive red cells from every group."
                : "সর্বজনীন গ্রহীতা (Universal Recipient) — যেকোনো গ্রুপের রক্ত নিতে পারে।"}
          </span>
        </div>
      )}

      <div className="grid gap-3 px-4 pb-4 sm:grid-cols-2 sm:px-5 sm:pb-5">
        <div className="rounded-2xl bg-success-50 p-4">
          <div className="flex items-center gap-1.5 text-success-700">
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            <h4 className="text-ui-xs font-bold uppercase tracking-wide">
              {en ? "Can donate to" : "দিতে পারে"}
            </h4>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {info.canDonateTo.map((g) => (
              <span
                key={g}
                className="rounded-lg bg-surface px-2.5 py-1 text-ui-sm font-bold text-success-700 ring-1 ring-success-200"
              >
                {g}
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-tint p-4">
          <div className="flex items-center gap-1.5 text-brand-700">
            <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
            <h4 className="text-ui-xs font-bold uppercase tracking-wide">
              {en ? "Can receive from" : "নিতে পারে"}
            </h4>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {info.canReceiveFrom.map((g) => (
              <span
                key={g}
                className="rounded-lg bg-surface px-2.5 py-1 text-ui-sm font-bold text-brand-700 ring-1 ring-brand-200"
              >
                {g}
              </span>
            ))}
          </div>
        </div>
      </div>

      <p className="border-t border-line px-4 py-3 text-ui-xs text-ink-3 sm:px-5">
        {en ? BLOOD_GROUP_FACTS[group] : BLOOD_GROUP_FACTS[group]}
      </p>
    </div>
  );
}
