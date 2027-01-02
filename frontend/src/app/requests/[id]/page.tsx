import RequestRecordTimeline from "@/components/RequestRecordTimeline";
import RequestResponseCard from "@/components/community/RequestResponseCard";
import RequestResponsesPanel from "@/components/community/RequestResponsesPanel";
import RequestStageTracker from "@/components/community/RequestStageTracker";
import RequestStatusUpdater from "@/components/community/RequestStatusUpdater";
import { fetchBloodRequestTimeline, fetchRequestResponses, getCommunityViewer } from "@/lib/community-data";
import { proximityLabel, proximityTier } from "@/lib/community";
import { MapPin } from "lucide-react";
import BloodGroupBadge from "@/components/BloodGroupBadge";
import type { Metadata } from "next";
import Link from "next/link";
import { Clock3, Phone } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import RequestPostHeader from "@/components/RequestPostHeader";
import { BreadcrumbList } from "@/components/seo/Breadcrumbs";
import { Card } from "@/components/ui/Card";
import { notFound } from "next/navigation";
import { site } from "@/data/site";
import { tr, type Lang } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { fmtDate } from "@/lib/format";
import { maskName } from "@/lib/sanitize";
import { getRequestStatus, relativeTime } from "@/lib/request";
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
    // Metadata only needs to know whether the safe public record exists.
    // Do not fetch patient or location fields for a tag that never uses them.
    .select("id")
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
  const viewer = await getCommunityViewer().catch(() => null);
  const currentUserId = viewer?.userId ?? null;
  const isOpen = ["pending", "approved", "responding"].includes(status);
  // Privacy-safe own-request check via RPC (the public detail page never
  // reads the raw blood_requests table).
  const safeRpc = async (name: string, args: Record<string, unknown>) => {
    try {
      const rpc = (supabase as unknown as { rpc: (n: string, a: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }> }).rpc;
      if (typeof rpc !== "function") return { data: null, error: new Error("unavailable") };
      return await rpc(name, args);
    } catch {
      return { data: null, error: new Error("unavailable") };
    }
  };
  const ownRequest = currentUserId
    ? await safeRpc("is_my_blood_request", { p_request_id: id }).then((r) => r.data === true)
    : false;
  const matchingDonors = isOpen
    ? await safeRpc("get_matching_donors", { p_request_id: id, p_limit: 6 }).then(({ data, error }) =>
        error || !Array.isArray(data)
          ? []
          : (data as Array<{ id: string; full_name: string; blood_group: string; district: string; upazila: string; match_rank: number; last_donation_date?: string | null; is_verified?: boolean | null }>),
      )
    : [];
  // Phase22 live tracking: phone-free recorded activity (public-safe).
  const timelineEvents = await fetchBloodRequestTimeline(id).catch(() => []);
  // Phone-free response loop (phase20): owner/staff see every offer,
  // a responder sees their own. Empty for everyone else.
  const responses = currentUserId ? await fetchRequestResponses(id).catch(() => []) : [];
  const canManageResponses = ownRequest || Boolean(viewer?.isStaff);
  const myResponse = responses.find((r) => r.is_mine) ?? null;

  const en = lang === "en";
  const statusInfo = getRequestStatus(r, en);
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
      <BreadcrumbList
        lang={lang}
        items={[
          { name: tx("হোম"), href: "/" },
          { name: tx("জরুরি অনুরোধ তালিকা"), href: "/requests" },
          { name: `${maskName(r.patient_name)} · ${r.blood_group}`, href: `/requests/${id}` },
        ]}
      />
      <div className="mx-auto max-w-2xl">
        <Link
          href="/requests"
          className="mb-6 inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline"
        >
          {tx("← সব অনুরোধ")}
        </Link>

        <Card className="overflow-hidden">
          <div className="p-4 sm:p-6">
            {/* The detail uses the same post header as the feed. The record
                timeline below retains the stored site marker; statusInfo only
                supplies the public urgency presentation. */}
            <RequestPostHeader
              bloodGroup={r.blood_group}
              title={maskName(r.patient_name)}
              titleAs="h1"
              detail
              meta={
                <>
                  <span className="inline-flex items-center gap-1 font-medium text-ink-3">
                    <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                    {relativeTime(r.created_at, en)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {r.units_needed} {tx("ইউনিট")}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="break-words">{r.hospital}</span>
                </>
              }
              statusLabel={statusInfo.label}
              statusColor={statusInfo.color}
              statusDot={statusInfo.dot}
            />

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

            <RequestResponseCard
              requestId={id}
              currentUserId={currentUserId}
              isOwnRequest={ownRequest}
              isOpen={isOpen}
              existingStatus={myResponse?.status ?? null}
              existingResponseId={myResponse?.id ?? null}
            />

            {(canManageResponses || responses.length > 0) && (
              <RequestResponsesPanel
                requestId={id}
                responses={responses}
                canManage={canManageResponses}
              />
            )}

            {canManageResponses && (
              <RequestStatusUpdater requestId={id} status={status} isStaff={Boolean(viewer?.isStaff)} />
            )}

            {matchingDonors.length > 0 && (
              <section aria-label={tx("Donors shown for reference")} className="mt-5 rounded-2xl border border-line bg-surface-2 p-4">
                <h2 className="font-semibold text-ink">{tx("Nearby donors in a compatible group")}</h2>
                <p className="mt-1 text-xs leading-5 text-ink-3">
                  {tx("Shown for reference only, with the donors' listing consent. Phone numbers are never shown here; eligibility and compatibility are confirmed by the hospital or blood bank.")}
                </p>
                <ul className="mt-3 space-y-2">
                  {matchingDonors.map((donor) => (
                    <li key={donor.id}>
                      <Link
                        href={`/donor/${donor.id}`}
                        className="flex min-h-11 flex-wrap items-center gap-2 rounded-xl bg-surface px-3 py-2 text-sm text-ink ring-1 ring-line transition hover:ring-brand-300"
                      >
                        <BloodGroupBadge group={donor.blood_group} size="sm" />
                        <span className="font-semibold">{donor.full_name}</span>
                        <span className="inline-flex items-center gap-1 text-ink-3">
                          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                          {[donor.district, donor.upazila].filter(Boolean).join(", ")}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <p className="mt-5 rounded-xl border border-warning-200 bg-warning-50 p-4 text-sm leading-6 text-ink-2 dark:border-warning-500/30 dark:bg-warning-500/10">
              {tx("This is a request record listed on the site. Details, status, and contact access may be outdated or unavailable; donor availability and response are not guaranteed. For urgent needs, contact a hospital or blood bank directly.")}
            </p>

            <RequestRecordTimeline createdAt={r.created_at} neededDate={r.needed_date} status={status} lang={lang} events={timelineEvents} />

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
              <Link href={`/community?request=${id}`} className="btn-outline min-h-11">
                {tx("Share in the blood community")}
              </Link>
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

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-ink-3">{label}</p>
      <p className="font-medium text-ink">{value}</p>
    </div>
  );
}
