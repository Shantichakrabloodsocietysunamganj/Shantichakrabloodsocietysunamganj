import RequestRecordTimeline from "@/components/RequestRecordTimeline";
import type { Metadata } from "next";
import Link from "next/link";
import { Phone } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import BloodGroupBadge from "@/components/BloodGroupBadge";
import { Card } from "@/components/ui/Card";
import { notFound } from "next/navigation";
import { site } from "@/data/site";
import { tr, type Lang } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { fmtDate } from "@/lib/format";
import { maskName } from "@/lib/sanitize";
import type { PublicBloodRequest } from "@/lib/types";
import { SITE_URL } from "@/lib/site-url";

// Public detail is built only from the safe view — raw contact_phone and
// medical fields (hemoglobin/disease/age/gender) are never selected.

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const lang = await getLang();
  const supabase = await createClient();
  const { data: req, error } = await supabase
    .from("public_blood_requests")
    .select("patient_name, blood_group, hospital, district")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Public record unavailable");
  if (!req) return {
    title: lang === "en" ? "Blood request not found" : "রক্তের অনুরোধ পাওয়া যায়নি",
    robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
  };

  const title =
    lang === "en"
      ? "Listed blood request | Shantichakra Blood Society"
      : "তালিকাভুক্ত রক্তের অনুরোধ | শান্তিচক্র ব্লাড সোসাইটি";
  const description =
    lang === "en"
      ? "This request record's details and status may be outdated; donor availability and response are not guaranteed."
      : "এই অনুরোধের তথ্য ও অবস্থা পুরোনো হতে পারে; দাতা পাওয়া বা সাড়া নিশ্চিত নয়।";

  return {
    title,
    description,
    robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
    alternates: { canonical: `/requests/${id}` },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/requests/${id}`,
      type: "article",
    },
  };
}

function fmt(d: string, lang: Lang) {
  return fmtDate(d, lang);
}

export default async function RequestDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  const supabase = await createClient();
  const { data: req, error } = await supabase
    .from("public_blood_requests")
    .select(
      "id, patient_name, blood_group, units_needed, hospital, district, upazila, needed_date, contact_name, message, blood_component, status, created_at",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Public record unavailable");
  if (!req) notFound();

  const r = req as PublicBloodRequest;
  const status = r.status ?? "pending";
  const diffH = (new Date(`${r.needed_date}T00:00:00+06:00`).getTime() - Date.now()) / 3600000;
  const urgent = diffH < 24 && diffH > -24;

  // Share text keeps only public-safe fields — never phone or medical details.
  const shareHeading = urgent
    ? tx("জরুরি রক্তের অনুরোধ")
    : tx("রক্তের অনুরোধ");
  const shareText = `*${shareHeading}*\n\n${tx("গ্রুপ")}: ${r.blood_group}\n${tx("ইউনিট")}: ${r.units_needed}\n${tx("হাসপাতাল")}: ${r.hospital}\n${tx("এলাকা")}: ${tx(r.upazila)}\n${tx("তারিখ")}: ${fmt(r.needed_date, lang)}\n${lang === "en" ? "Details and contact" : "বিস্তারিত ও যোগাযোগ"}: ${SITE_URL}/requests/${id}\n— ${tx(site.name)}`;
  const waUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;



  return (
    <div className="container-page pb-28 pt-10 lg:pb-10">
      <div className="mx-auto max-w-2xl">
        <Link
          href="/requests"
          className="mb-6 inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline"
        >
          {tx("← সব অনুরোধ")}
        </Link>

        <Card className="overflow-hidden">
          {/* header */}
          <div className="flex items-center justify-between bg-gradient-to-r from-brand-600 to-brand-500 px-6 py-4 text-white">
            <span className="inline-flex items-center gap-2 text-sm font-bold">
              {urgent && (
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-surface opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-surface" />
                </span>
              )}
              {urgent ? tx("জরুরি") : tx("রক্তের অনুরোধ")}
            </span>
            <StatusPill status={status} lang={lang} />
          </div>

          <div className="p-6">
            <div className="flex items-start gap-4">
              <BloodGroupBadge group={r.blood_group} size="lg" />
              <div>
                <h1 className="font-display text-2xl font-extrabold text-ink">
                  {maskName(r.patient_name)}
                </h1>
                <p className="mt-1 text-sm text-ink-3">
                  {r.units_needed} {tx("ইউনিট •")} {r.hospital}
                </p>
              </div>
            </div>

            {/* details grid — public-safe fields only */}
            <div className="mt-6 grid grid-cols-2 gap-4 text-sm">
              <Detail label={tx("এলাকা")} value={`${r.district}, ${r.upazila}`} />
              <Detail label={tx("লাগবে তারিখ")} value={fmt(r.needed_date, lang)} />
              <Detail label={tx("যোগাযোগ")} value={maskName(r.contact_name)} />
              {r.blood_component && (
                <Detail
                  label={tx("কী দরকার")}
                  value={
                    r.blood_component === "platelets"
                      ? tx("প্লেটলেট")
                      : r.blood_component === "plasma"
                        ? tx("প্লাজমা")
                        : tx("সম্পূর্ণ রক্ত")
                  }
                />
              )}
            </div>

            {r.message && (
              <div className="mt-5 rounded-xl bg-surface-2 p-4 text-sm leading-relaxed text-ink-2">
                {r.message}
              </div>
            )}

            <p className="mt-5 rounded-xl border border-warning-200 bg-warning-50 p-4 text-sm leading-6 text-ink-2 dark:border-warning-500/30 dark:bg-warning-500/10">
              {tx("This is a request record listed on the site. Details, status, and contact access may be outdated or unavailable; donor availability and response are not guaranteed. For urgent needs, contact a hospital or blood bank directly.")}
            </p>

            <RequestRecordTimeline createdAt={r.created_at} neededDate={r.needed_date} status={status} lang={lang} />

            {/* CTAs — contact always goes through the rate-limited endpoint */}
            <div className="mt-6 flex flex-wrap gap-3 border-t border-line pt-5">
              <a href={`/api/requests/${id}/contact?channel=call`} className="btn-primary">
                {tx("কল করুন")}
              </a>
              <a
                href={`/api/requests/${id}/contact?channel=whatsapp`}
                className="btn bg-[#087749] text-white hover:opacity-90"
              >
                {tx("WhatsApp-এ যোগাযোগ করুন")}
              </a>
              <a
                href={waUrl} data-surface="detail"
                target="_blank"
                rel="noreferrer"
                className="btn-outline min-h-11"
              >
                {tx("WhatsApp-এ শেয়ার করুন")}
              </a>
            </div>
          </div>
        </Card>
      </div>

      {/* মোবাইলে হাতের কাছে সবসময় — কল ও শেয়ার (ডেস্কটপে কার্ডের ভেতরেই আছে) */}
      <div className="fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 border-t border-line bg-surface/95 px-3 py-2.5 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-2xl items-center gap-2">
          <a
            href={`/api/requests/${id}/contact?channel=call`}
            className="btn-primary min-h-11 flex-1 justify-center"
          >
            <Phone className="h-4 w-4" aria-hidden="true" />
            {tx("কল করুন")}
          </a>
          <a
            href={waUrl} data-surface="detail"
            target="_blank"
            rel="noreferrer"
            className="btn-outline min-h-11 flex-1 justify-center"
          >
            {tx("শেয়ার করুন")}
          </a>
        </div>
      </div>
      {/* মোবাইলের স্থির কল-বারের জন্য জায়গা — ফুটারের শেষ লিংক যেন ঢেকে না যায় */}
      <div className="h-16 lg:hidden" aria-hidden="true" />
    </div>
  );
}

function StatusPill({ status, lang }: { status: string; lang: Lang }) {
  const tx = (v: string) => tr(v, lang);
  const map: Record<string, string> = {
    pending: "bg-amber-500",
    approved: "bg-brand-500",
    completed: "bg-success-500",
    cancelled: "bg-surface-20",
  };
  const labels: Record<string, string> = {
    pending: tx("সক্রিয় হিসেবে চিহ্নিত"),
    approved: tx("সক্রিয় হিসেবে চিহ্নিত"),
    completed: tx("সম্পন্ন হিসেবে চিহ্নিত"),
    cancelled: tx("বাতিল"),
  };
  const label = labels[status];
  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-bold text-white ${map[status] ?? "bg-surface-20"}`}
    >
      {label ? tx(label) : status}
    </span>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-ink-3">{label}</p>
      <p className="font-medium text-ink">{value}</p>
    </div>
  );
}
