import type { PublicDonor } from "@/lib/types";
import type { Lang } from "@/lib/i18n";
import BloodGroupBadge from "./BloodGroupBadge";
import Link from "next/link";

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
    <article className="ui-surface-card flex h-full flex-col rounded-2xl p-4 transition-shadow hover:shadow-card sm:p-5">
      <div className="flex items-start gap-3 sm:gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-50 font-display text-lg font-bold text-brand-700 ring-1 ring-brand-100 dark:bg-brand-900/30 dark:text-brand-200 dark:ring-brand-800">
          {initials || "?"}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 break-words font-display text-base font-bold leading-snug text-ink">{donor.full_name}</h3>
          <p className="mt-1.5 break-words text-sm leading-5 text-ink/60">
            {donor.district}, {donor.upazila}
          </p>
        </div>
        <BloodGroupBadge group={donor.blood_group} />
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-4 dark:border-slate-700">
        <Link href={`/donor/${donor.id}`} className="btn-ghost min-h-11 !px-3 !py-2 text-xs">
          {en ? "Public card" : "পাবলিক কার্ড"}
        </Link>
        <div className="flex items-center gap-2">
          {canContact ? (
            <>
              <a
                href={`/api/donors/${donor.id}/contact?channel=whatsapp`}
                target="_blank"
                rel="noreferrer"
                className="focus-ring inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#25D366] text-white transition-colors hover:bg-[#1eae54]"
                aria-label={en ? `WhatsApp ${donor.full_name}` : `${donor.full_name}-কে WhatsApp`}
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M.057 24l1.687-6.163a11.867 11.867 0 0 1-1.587-5.945C.16 5.335 5.495 0 12.05 0a11.82 11.82 0 0 1 8.413 3.488 11.82 11.82 0 0 1 3.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 0 1-5.688-1.448L.057 24z" />
                </svg>
              </a>
              <a
                href={`/api/donors/${donor.id}/contact?channel=call`}
                className="btn-primary min-h-11 !px-3 !py-2 text-xs"
                aria-label={en ? `Call ${donor.full_name}` : `${donor.full_name}-কে কল`}
              >
                {en ? "Call" : "কল"}
              </a>
            </>
          ) : (
            <span
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-zinc-100 px-3 text-xs font-semibold text-zinc-600 dark:bg-slate-800 dark:text-slate-300"
              title={en ? "Phone access is restricted" : "ফোন দেখার অনুমতি সীমিত"}
            >
              <LockIcon /> {en ? "Number protected" : "নম্বর সুরক্ষিত"}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

function LockIcon() {
  return (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}
