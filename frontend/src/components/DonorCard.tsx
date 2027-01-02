import type { PublicDonor } from "@/lib/types";
import type { Lang } from "@/lib/i18n";
import BloodGroupBadge from "./BloodGroupBadge";
import Link from "next/link";
import { BadgeCheck, MapPin, Phone, UsersRound } from "lucide-react";
import { fmtDate } from "@/lib/format";

import { tr } from "@/lib/i18n";
import { proximityLabel } from "@/lib/community";
import { SmartImage } from "@/components/ui/SmartImage";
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
        {donor.photo_url ? (
          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full ring-1 ring-brand-100">
            <SmartImage src={donor.photo_url} alt="" sizes="44px" className="object-cover" />
          </div>
        ) : (
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-tint font-display text-ui-base font-bold text-on-tint ring-1 ring-brand-100">
            {initials || "?"}
          </div>
        )}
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

      {(donor.availability_status || donor.is_verified || donor.last_donation_date) && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {donor.availability_status === "available" && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/10">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
              {en ? "Available now" : "এখন প্রস্তুত আছেন"}
            </span>
          )}
          {Boolean(donor.is_verified) && (
            <span className="inline-flex items-center gap-1 rounded-full bg-tint px-2 py-0.5 text-xs font-bold text-brand">
              <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {en ? "Verified donor" : "যাচাইকৃত দাতা"}
            </span>
          )}
          {donor.last_donation_date && (
            <span className="inline-flex items-center rounded-full bg-surface-2 px-2 py-0.5 text-xs font-medium text-ink-2 ring-1 ring-line">
              {en ? `Last donation ${fmtDate(donor.last_donation_date, lang)}` : `শেষ দান ${fmtDate(donor.last_donation_date, lang)}`}
            </span>
          )}
        </div>
      )}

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
