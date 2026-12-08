"use client";

import Link from "next/link";
import { Clock, Droplets, Hospital, MapPin, Phone } from "lucide-react";
import type { PublicBloodRequest } from "@/lib/types";
import type { Lang } from "@/lib/i18n";
import BloodGroupBadge from "./BloodGroupBadge";
import {
  componentLabel,
  formatDate,
  getRequestStatus,
  initialsOf,
  relativeTime,
} from "@/lib/request";
import { maskName } from "@/lib/sanitize";
import { tr, trFor } from "@/lib/i18n";

export default function RequesterCard({
  req,
  lang = "bn",
  fresh = false,
}: {
  req: PublicBloodRequest;
  lang?: Lang;
  fresh?: boolean;
}) {
  const ti = (text: string) => trFor("components/RequesterCard", text, lang);
  const en = lang === "en";
  const status = getRequestStatus(req, en);
  const critical = status.key === "critical" || status.key === "urgent";
  const patientName = maskName(req.patient_name);

  return (
    <article
      className={`group relative flex h-full flex-col rounded-3xl border border-line bg-surface p-4 shadow-xs transition-shadow hover:shadow-card sm:p-5 ${critical ? "border-l-4 border-l-blood-500" : ""} ${fresh ? "animate-pop ring-2 ring-blood-500/60" : ""}`}
    >
      {fresh && (
        <span className="absolute -top-2.5 left-4 z-10 inline-flex min-h-6 items-center gap-1 rounded-full bg-blood-600 px-2.5 py-1 text-[10px] font-bold text-white shadow-sm">
          <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-surface opacity-80" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-surface" />
          </span>
          {ti("NEW")}
        </span>
      )}

      <div className="flex items-start gap-3">
        <div className="relative shrink-0">
          <div
            className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blood-500 to-blood-700 font-display text-lg font-extrabold text-white shadow-sm"
            aria-hidden="true"
          >
            {initialsOf(patientName)}
          </div>
          <span
            className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-lg bg-surface text-blood-600 shadow-xs ring-1 ring-line"
            aria-hidden="true"
          >
            <Droplets className="h-3.5 w-3.5" strokeWidth={2.2} />
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <h2 className="break-words font-display text-base font-bold text-ink">
            {patientName}
          </h2>
          <p className="mt-1 flex items-start gap-1 text-sm leading-5 text-ink-2">
            <MapPin
              className="mt-0.5 h-4 w-4 shrink-0 text-blood-500"
              strokeWidth={1.9}
              aria-hidden="true"
            />
            <span className="break-words">
              {req.upazila}
              {req.district ? `, ${req.district}` : ""}
            </span>
          </p>
          <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-blood-600">
            {ti("Needs blood")}
          </p>
        </div>

        <BloodGroupBadge group={req.blood_group} />
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4 text-sm">
        <div>
          <dt className="text-xs font-medium text-ink-3">{ti("Units")}</dt>
          <dd className="mt-1 font-semibold text-ink-2">
            {req.units_needed} {ti("unit(s)")}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-ink-3">{ti("Component")}</dt>
          <dd className="mt-1 break-words font-semibold text-ink-2">
            {componentLabel(req.blood_component, en)}
          </dd>
        </div>
        <div className="col-span-2">
          <dt className="text-xs font-medium text-ink-3">{ti("Hospital")}</dt>
          <dd className="mt-1 flex items-start gap-1.5 break-words font-semibold text-ink-2">
            <Hospital
              className="mt-0.5 h-4 w-4 shrink-0 text-ink-3"
              strokeWidth={1.9}
              aria-hidden="true"
            />
            {req.hospital}
          </dd>
        </div>
        <div className="col-span-2">
          <dt className="text-xs font-medium text-ink-3">{ti("Needed on")}</dt>
          <dd className="mt-1 font-semibold text-ink-2">
            {formatDate(req.needed_date, en)}
          </dd>
        </div>
      </dl>

      <div className="mt-auto border-t border-line pt-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span
            className={`inline-flex min-h-8 items-center gap-1.5 text-xs font-semibold ${status.color}`}
          >
            <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
              {status.pulse && (
                <span
                  className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-70 ${status.dot}`}
                />
              )}
              <span
                className={`relative inline-flex h-2 w-2 rounded-full ${status.dot}`}
              />
            </span>
            {status.label}
          </span>
          <span
            className="inline-flex items-center gap-1 text-xs text-ink-3"
            title={relativeTime(req.created_at, en)}
          >
            <Clock
              className="h-3.5 w-3.5"
              strokeWidth={1.9}
              aria-hidden="true"
            />
            {relativeTime(req.created_at, en)}
          </span>
        </div>

        <Link href={`/requests/${req.id}`} className="btn-outline mt-3 w-full">
          {ti("Request details")}
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <p className="min-w-0 text-xs text-ink-3">
            <span>{ti("Requested by")}: </span>
            <span className="font-semibold text-ink">
              {maskName(req.contact_name)}
            </span>
          </p>
          <div className="flex items-center gap-2">
            <a
              href={`/api/requests/${req.id}/contact?channel=whatsapp`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-11 min-w-11 items-center justify-center rounded-xl bg-[#25D366] px-3 text-white transition hover:brightness-95"
              aria-label={
                en
                  ? `WhatsApp about ${patientName}'s request`
                  : `${patientName}-এর জন্য WhatsApp`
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
              href={`/api/requests/${req.id}/contact?channel=call`}
              className="btn-blood"
              aria-label={
                en
                  ? `Call about ${patientName}'s request`
                  : `${patientName}-এর জন্য কল`
              }
            >
              <Phone className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              {ti("Call")}
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}
