import Link from "next/link";
import { Clock3, MapPin, Phone } from "lucide-react";
import type { PublicBloodRequest } from "@/lib/types";
import type { Lang } from "@/lib/i18n";
import { formatDate, getRequestStatus, relativeTime } from "@/lib/request";
import { maskName } from "@/lib/sanitize";
import BloodGroupBadge from "./BloodGroupBadge";
import WhatsAppShare from "./WhatsAppShare";
import { tr, trFor } from "@/lib/i18n";

export default function RequestCard({
  req,
  lang = "bn",
}: {
  req: PublicBloodRequest;
  lang?: Lang;
}) {
  const ti = (text: string) => trFor("components/RequestCard", text, lang);
  const en = lang === "en";
  const status = getRequestStatus(req, en);
  const urgent = status.key === "critical" || status.key === "urgent";
  const patientName = maskName(req.patient_name);
  const timeline = [
    { key: "approved", label: ti("Live") },
    { key: "completed", label: ti("Fulfilled") },
  ];
  const timelineOrder: Record<string, number> = {
    pending: 0,
    approved: 0,
    completed: 1,
  };
  const currentStep = timelineOrder[req.status] ?? 0;

  return (
    <article
      className={`border border-line bg-surface shadow-xs flex h-full flex-col overflow-hidden rounded-2xl ${urgent ? "border-l-4 border-l-blood-500" : ""}`}
    >
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        {/* FB পোস্ট-হেডার (Phase 6): বৃত্ত গ্রুপ-ব্যাজ + নাম + সময়/ইউনিট/হাসপাতাল
            মেটা + স্ট্যাটাস পিল — আগের রঙিন ব্যান্ডের বদলে পরিচিত পোস্টের রূপ। */}
        <div className="flex items-start gap-3">
          <BloodGroupBadge group={req.blood_group} size="lg" />
          <div className="min-w-0 flex-1">
            <h2 className="line-clamp-2 break-words font-display text-base font-bold leading-snug text-ink">
              {en
                ? `Blood request listed for ${patientName}`
                : `${patientName}-এর জন্য রক্তের অনুরোধ তালিকাভুক্ত`}
            </h2>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm leading-5 text-ink-2">
              <span className="inline-flex items-center gap-1 font-medium text-ink-3">
                <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                {relativeTime(req.created_at, en)}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {req.units_needed} {ti("units")}
              </span>
              <span aria-hidden="true">·</span>
              <span className="break-words">{req.hospital}</span>
              {/* স্ট্যাটাস পিল মেটার শেষে ফ্লোতে: লম্বা লেবেলেও শিরোনাম চাপে না,
                  সরু স্ক্রিনে নিজে নিচের লাইনে নেমে যায় */}
              <span
                className={`inline-flex min-h-8 items-center gap-2 rounded-full bg-surface px-3 text-xs font-bold ${status.color}`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${status.dot}`}
                  aria-hidden="true"
                />
                {status.label}
              </span>
            </p>
          </div>
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4">
          <div>
            <dt className="text-xs font-medium text-ink-3">{ti("Location")}</dt>
            <dd className="mt-1 flex items-start gap-1.5 break-words text-sm font-semibold text-ink">
              <MapPin
                className="mt-0.5 h-4 w-4 shrink-0 text-brand"
                aria-hidden="true"
              />
              {req.upazila}
              {req.district ? `, ${req.district}` : ""}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-ink-3">
              {ti("Needed by")}
            </dt>
            <dd className="mt-1 text-sm font-semibold text-ink">
              {formatDate(req.needed_date, en)}
            </dd>
          </div>
          <div className="col-span-2">
            <dt className="text-xs font-medium text-ink-3">
              {ti("Contact name")}
            </dt>
            <dd className="mt-1 text-sm font-semibold text-ink">
              {maskName(req.contact_name)}
            </dd>
          </div>
        </dl>

        {req.message && (
          <p className="mt-4 line-clamp-3 rounded-xl bg-surface-2 p-3 text-sm leading-6 text-ink-2">
            {req.message}
          </p>
        )}

        <div className="mt-auto border-t border-line pt-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href={`/requests/${req.id}`}
              className="btn-outline min-h-12 px-3.5 text-sm"
            >
              {ti("Request details")}
            </Link>
            <div className="flex flex-1 items-center gap-2">
              <WhatsAppShare req={req} />
              <a
                href={`/api/requests/${req.id}/contact?channel=call`}
                className="btn-primary min-h-12 flex-1 px-4 text-sm"
                aria-label={
                  en
                    ? `Call about ${patientName}'s request`
                    : `${patientName}-এর অনুরোধে কল করুন`
                }
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                {ti("Call")}
              </a>
            </div>
          </div>

          <div
            role="group"
            className="mt-4 flex items-center border-t border-line pt-3"
            aria-label={ti("Request status timeline")}
          >
            {timeline.map((step, index) => {
              const done = req.status !== "cancelled" && currentStep >= index;
              return (
                <div
                  key={step.key}
                  className="flex flex-1 flex-col items-center gap-1"
                >
                  <span
                    className={`h-3 w-3 rounded-full ${done ? "bg-brand-600" : "bg-surface-3 "}`}
                    aria-hidden="true"
                  />
                  <span
                    className={`text-xs font-medium ${done ? "text-brand " : "text-ink-3"}`}
                  >
                    {step.label}
                  </span>
                </div>
              );
            })}
            {req.status === "cancelled" && (
              <span className="ml-2 shrink-0 text-xs font-bold text-blood">
                ✕ {ti("Cancelled")}
              </span>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
