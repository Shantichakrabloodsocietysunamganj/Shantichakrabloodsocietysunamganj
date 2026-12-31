import type { PublicDonor } from "@/lib/types";
import type { Lang } from "@/lib/i18n";
import BloodGroupBadge from "./BloodGroupBadge";
import Link from "next/link";
import { MapPin, Phone, UsersRound } from "lucide-react";

import { tr } from "@/lib/i18n";
export default function DonorCard({
  donor,
  lang = "bn",
  onContactRequest,
}: {
  donor: PublicDonor;
  lang?: Lang;
  onContactRequest?: () => void;
}) {
  const en = lang === "en";
  const initials = donor.full_name.trim().charAt(0).toUpperCase();
  const place = [donor.district, donor.upazila].filter(Boolean).join(", ");

  return (
    <article className="flex h-full flex-col rounded-2xl border border-line bg-surface p-4 shadow-xs transition-all duration-200 hover:border-line-strong hover:shadow-card">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-tint font-display text-ui-base font-bold text-on-tint ring-1 ring-brand-100">
          {initials || "?"}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 break-words font-display text-ui-base font-bold leading-snug text-ink">
            {donor.full_name}
          </h3>
          <p className="mt-1 flex items-center gap-1 text-ui-xs text-ink-2">
            <MapPin
              className="h-3.5 w-3.5 shrink-0 text-ink-3"
              aria-hidden="true"
            />
            <span className="truncate">
              {place}
            </span>
          </p>
        </div>
        <BloodGroupBadge group={donor.blood_group} />
      </div>

      <div className="mt-4 border-t border-line pt-3">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-ui-xs font-medium text-ink-3">
            <UsersRound
              className="h-3.5 w-3.5 shrink-0 text-ink-3"
              aria-hidden="true"
            />
            {tr("Public donor listing", lang)}
          </span>
          <Link href={`/donor/${donor.id}`} className="btn-ghost btn-sm min-h-11 shrink-0 px-3">
            {tr("View", lang)}
          </Link>
        </div>
        {onContactRequest ? (
          <button type="button" onClick={onContactRequest} className="btn-primary mt-3 min-h-12 w-full" aria-label={en ? `Request ${donor.full_name}'s phone number` : `${donor.full_name}-এর ফোন নম্বরের অনুরোধ`}>
            <Phone className="h-4 w-4" aria-hidden="true" />
            {en ? "Request number" : "নম্বরের অনুরোধ"}
          </button>
        ) : (
          <Link href={`/donors?request=${encodeURIComponent(donor.id)}`} className="btn-primary mt-3 min-h-12 w-full" aria-label={en ? `Request ${donor.full_name}'s phone number` : `${donor.full_name}-এর ফোন নম্বরের অনুরোধ`}>
            <Phone className="h-4 w-4" aria-hidden="true" />
            {en ? "Request number" : "নম্বরের অনুরোধ"}
          </Link>
        )}
      </div>
    </article>
  );
}
