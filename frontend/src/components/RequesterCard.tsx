"use client";

import Link from "next/link";
import { Clock, Droplets, Hospital, MapPin, Phone } from "lucide-react";
import type { PublicBloodRequest } from "@/lib/types";
import type { Lang } from "@/lib/i18n";
import BloodGroupBadge from "./BloodGroupBadge";
import { componentLabel, formatDate, getRequestStatus, initialsOf, relativeTime } from "@/lib/request";
import { maskName } from "@/lib/sanitize";

export default function RequesterCard({
  req,
  lang = "bn",
  fresh = false,
}: {
  req: PublicBloodRequest;
  lang?: Lang;
  fresh?: boolean;
}) {
  const en = lang === "en";
  const status = getRequestStatus(req, en);
  const critical = status.key === "critical" || status.key === "urgent";
  const patientName = maskName(req.patient_name);

  return (
    <article className={`ui-surface-card group relative flex h-full flex-col rounded-2xl p-4 shadow-sm transition-shadow sm:p-5 ${critical ? "border-l-4 border-l-blood-500" : ""} ${fresh ? "animate-pop ring-2 ring-blood-500/60" : ""}`}>
      {fresh && (
        <span className="absolute -top-2.5 left-4 z-10 inline-flex min-h-6 items-center gap-1 rounded-full bg-blood-600 px-2.5 py-1 text-[10px] font-bold text-white shadow-sm">
          <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-80" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-white" />
          </span>
          {en ? "NEW" : "এইমাত্র এলো"}
        </span>
      )}

      <div className="flex items-start gap-3">
        <div className="relative shrink-0">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blood-500 to-blood-700 font-display text-lg font-extrabold text-white shadow-sm" aria-hidden="true">
            {initialsOf(patientName)}
          </div>
          <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-lg bg-white text-blood-600 shadow-sm ring-1 ring-blood-100 dark:bg-slate-900" aria-hidden="true">
            <Droplets className="h-3.5 w-3.5" strokeWidth={2.2} />
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <h2 className="break-words font-display text-base font-bold text-ink">{patientName}</h2>
          <p className="mt-1 flex items-start gap-1 text-sm leading-5 text-ink/60">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blood-500" strokeWidth={1.9} aria-hidden="true" />
            <span className="break-words">{req.upazila}{req.district ? `, ${req.district}` : ""}</span>
          </p>
          <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-blood-600">{en ? "Needs blood" : "রক্ত প্রয়োজন"}</p>
        </div>

        <BloodGroupBadge group={req.blood_group} />
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-zinc-100 pt-4 text-sm dark:border-slate-700">
        <div>
          <dt className="text-xs font-medium text-ink/45">{en ? "Units" : "ইউনিট"}</dt>
          <dd className="mt-1 font-semibold text-ink/80">{req.units_needed} {en ? "unit(s)" : "ব্যাগ"}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-ink/45">{en ? "Component" : "কী দরকার"}</dt>
          <dd className="mt-1 break-words font-semibold text-ink/80">{componentLabel(req.blood_component, en)}</dd>
        </div>
        <div className="col-span-2">
          <dt className="text-xs font-medium text-ink/45">{en ? "Hospital" : "হাসপাতাল"}</dt>
          <dd className="mt-1 flex items-start gap-1.5 break-words font-semibold text-ink/80">
            <Hospital className="mt-0.5 h-4 w-4 shrink-0 text-ink/40" strokeWidth={1.9} aria-hidden="true" />
            {req.hospital}
          </dd>
        </div>
        <div className="col-span-2">
          <dt className="text-xs font-medium text-ink/45">{en ? "Needed on" : "লাগবে যেদিন"}</dt>
          <dd className="mt-1 font-semibold text-ink/80">{formatDate(req.needed_date, en)}</dd>
        </div>
      </dl>

      <div className="mt-auto border-t border-zinc-100 pt-4 dark:border-slate-700">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className={`inline-flex min-h-8 items-center gap-1.5 text-xs font-semibold ${status.color}`}>
            <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
              {status.pulse && <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-70 ${status.dot}`} />}
              <span className={`relative inline-flex h-2 w-2 rounded-full ${status.dot}`} />
            </span>
            {status.label}
          </span>
          <span className="inline-flex items-center gap-1 text-xs text-ink/45" title={relativeTime(req.created_at, en)}>
            <Clock className="h-3.5 w-3.5" strokeWidth={1.9} aria-hidden="true" />
            {relativeTime(req.created_at, en)}
          </span>
        </div>

        <Link href={`/requests/${req.id}`} className="btn-outline mt-3 min-h-11 w-full !px-3 !py-2 text-sm">
          {en ? "Request details" : "অনুরোধের বিস্তারিত"}
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <p className="min-w-0 text-xs text-ink/55">
            <span>{en ? "Requested by" : "অনুরোধকারী"}: </span>
            <span className="font-semibold text-ink/75">{maskName(req.contact_name)}</span>
          </p>
          <div className="flex items-center gap-2">
            <a
              href={`/api/requests/${req.id}/contact?channel=whatsapp`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl bg-[#25D366] px-3 text-white transition hover:brightness-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#128C7E]"
              aria-label={en ? `WhatsApp about ${patientName}'s request` : `${patientName}-এর জন্য WhatsApp`}
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M.057 24l1.687-6.163a11.867 11.867 0 0 1-1.587-5.945C.16 5.335 5.495 0 12.05 0a11.82 11.82 0 0 1 8.413 3.488 11.82 11.82 0 0 1 3.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 0 1-5.688-1.448L.057 24z" /></svg>
            </a>
            <a href={`/api/requests/${req.id}/contact?channel=call`} className="btn-blood min-h-11 !px-3 !py-2 text-sm" aria-label={en ? `Call about ${patientName}'s request` : `${patientName}-এর জন্য কল`}>
              <Phone className="h-4 w-4" strokeWidth={2} aria-hidden="true" />{en ? "Call" : "কল"}
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}
