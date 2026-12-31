import type { ReactNode } from "react";
import BloodGroupBadge from "./BloodGroupBadge";

/**
 * Facebook post header shared by request cards and the public detail page.
 * Copy, status and dates are computed by the caller so this component stays
 * presentational and does not introduce another translation/privacy path.
 */
export default function RequestPostHeader({
  bloodGroup,
  title,
  titleAs = "h2",
  meta,
  statusLabel,
  statusColor,
  statusDot,
  detail = false,
}: {
  bloodGroup: string;
  title: ReactNode;
  titleAs?: "h1" | "h2" | "h3";
  meta: ReactNode;
  statusLabel: string;
  statusColor: string;
  statusDot: string;
  detail?: boolean;
}) {
  const TitleTag = titleAs;

  return (
    <div className="flex items-start gap-3">
      <BloodGroupBadge group={bloodGroup} size="lg" />
      <div className="min-w-0 flex-1">
        <TitleTag
          className={`line-clamp-2 break-words font-display font-bold leading-snug text-ink ${
            detail ? "text-2xl font-extrabold" : "text-base"
          }`}
        >
          {title}
        </TitleTag>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm leading-5 text-ink-2">
          {meta}
          <span
            className={`inline-flex min-h-8 items-center gap-2 rounded-full bg-surface px-3 text-xs font-bold ${statusColor}`}
          >
            <span
              className={`h-2 w-2 rounded-full ${statusDot}`}
              aria-hidden="true"
            />
            {statusLabel}
          </span>
        </div>
      </div>
    </div>
  );
}
