import type { PublicDonor } from "@/lib/types";
import type { Lang } from "@/lib/i18n";
import BloodGroupBadge from "./BloodGroupBadge";
import Link from "next/link";
import { MapPin, ShieldCheck } from "lucide-react";

import { tr, trFor } from "@/lib/i18n";
export default function DonorCard({
  donor,
  lang = "bn",
  canContact = false,
}: {
  donor: PublicDonor;
  lang?: Lang;
  canContact?: boolean;
}) {
  const en = lang === "en";
  const initials = donor.full_name.trim().charAt(0).toUpperCase();

  return (
    <article className="flex h-full flex-col rounded-3xl border border-line bg-surface p-4 shadow-xs transition-all duration-200 hover:border-line-strong hover:shadow-card">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-tint font-display text-ui-base font-bold text-brand-700 ring-1 ring-brand-100">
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
              {donor.district}, {donor.upazila}
            </span>
          </p>
        </div>
        <BloodGroupBadge group={donor.blood_group} />
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3">
        <span className="inline-flex items-center gap-1 text-ui-xs font-medium text-ink-3">
          <ShieldCheck
            className="h-3.5 w-3.5 text-success-600"
            aria-hidden="true"
          />
          {tr("Verified public card", lang)}
        </span>
        <div className="flex items-center gap-1.5">
          <Link href={`/donor/${donor.id}`} className="btn-ghost btn-sm">
            {tr("View", lang)}
          </Link>
          {canContact ? (
            <>
              <a
                href={`/api/donors/${donor.id}/contact?channel=whatsapp`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#25D366] text-white transition-colors hover:bg-[#1eae54]"
                aria-label={
                  en
                    ? `WhatsApp ${donor.full_name}`
                    : `${donor.full_name}-কে WhatsApp`
                }
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M.057 24l1.687-6.163a11.867 11.867 0 0 1-1.587-5.945C.16 5.335 5.495 0 12.05 0a11.82 11.82 0 0 1 8.413 3.488 11.82 11.82 0 0 1 3.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 0 1-5.688-1.448L.057 24z" />
                </svg>
              </a>
              <a
                href={`/api/donors/${donor.id}/contact?channel=call`}
                className="btn-primary btn-sm"
                aria-label={
                  en ? `Call ${donor.full_name}` : `${donor.full_name}-কে কল`
                }
              >
                {tr("Call", lang)}
              </a>
            </>
          ) : (
            <Link href="/request-blood" className="btn-outline btn-sm">
              {trFor("components/DonorCard", "Request", lang)}
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
