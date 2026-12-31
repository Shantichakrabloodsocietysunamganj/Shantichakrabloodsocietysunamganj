"use client";

import { Users } from "lucide-react";
import { BLOOD_GROUPS } from "@/data/constants";
import BloodGroupBadge from "@/components/BloodGroupBadge";
import { t, type Lang } from "@/lib/i18n";

/** Facebook-style quick filters for the request feed. */
export default function RequestGroupTabs({
  lang,
  value,
  onChange,
}: {
  lang: Lang;
  value: string;
  onChange: (group: string) => void;
}) {
  const options = ["", ...BLOOD_GROUPS];

  return (
    <div
      role="group"
      aria-label={t("requests.groupTabs", lang)}
      className="scroll-x flex gap-2 overflow-x-auto pb-1"
    >
      {options.map((option) => {
        const active = value === option;
        const label = option
          ? `${option} ${t("donors.group", lang)}`
          : t("donors.allGroups", lang);
        return (
          <button
            key={option || "all"}
            type="button"
            aria-label={label}
            aria-pressed={active}
            aria-controls="request-feed-results"
            onClick={() => onChange(option)}
            className={`inline-flex min-h-12 min-w-12 shrink-0 items-center justify-center gap-2 rounded-full border px-2 text-ui-sm font-semibold transition-colors ${
              option ? "" : "px-4"
            } ${
              active
                ? "border-brand-600 bg-brand-600 text-white shadow-xs"
                : "border-line bg-surface text-ink-2 hover:border-brand-300 hover:bg-tint hover:text-ink"
            }`}
          >
            {option ? (
              <BloodGroupBadge group={option} size="sm" />
            ) : (
              <>
                <Users className="h-4 w-4" aria-hidden="true" />
                <span>{t("donors.allGroups", lang)}</span>
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}
