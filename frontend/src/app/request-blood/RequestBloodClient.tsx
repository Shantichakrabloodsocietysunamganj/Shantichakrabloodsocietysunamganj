"use client";

import { useSubmissionLock } from "@/lib/useSubmissionLock";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  Droplet,
  Phone,
} from "lucide-react";
import { scrollToPageTop } from "@/lib/motion";
import {
  createManagementToken,
  firstFollowUpAt,
  rememberOwnedBloodRequest,
} from "@/lib/requestOwnership";
import type { BloodRequest, PublicBloodRequest } from "@/lib/types";
import { useLang } from "@/lib/useLang";
import { normalizeBdPhone } from "@/lib/phone";
import CopyButton from "@/components/CopyButton";
import WhatsAppShare from "@/components/WhatsAppShare";
import { absoluteUrl } from "@/lib/site-url";
import { site } from "@/data/site";
import { toPublicRequest } from "@/lib/sanitize";
import {
  clearRequestDraft,
  hasDraftValues,
  readRequestDraft,
  writeRequestDraft,
} from "@/lib/requestDraft";

import { trFor } from "@/lib/i18n";
import { OptionalFields, RequiredFields } from "./RequestFields";
import RequestPreview from "./RequestPreview";
import { Card } from "@/components/ui/Card";
import { ProgressSteps } from "@/components/ui/ProgressSteps";
import { Timeline } from "@/components/ui/Timeline";
import { Callout } from "@/components/ui/Callout";
import Reveal from "@/components/Reveal";

// Page order: the first invalid field in this list receives focus.
/* প্রতি ধাপের ঘর — পরের ধাপে যাওয়ার আগে এগুলো যাচাই হয়। */
const STEP_FIELDS: string[][] = [
  ["patient_name", "hospital", "district", "upazila"],
  ["blood_group", "units_needed", "needed_date", "hemoglobin", "blood_component"],
  ["contact_name", "contact_phone"],
];
const OPTIONAL_FIELDS = ["patient_age", "patient_gender", "disease", "message"];
const FIELD_ORDER = [
  "blood_group",
  "units_needed",
  "patient_name",
  "hospital",
  "district",
  "upazila",
  "needed_date",
  "hemoglobin",
  "blood_component",
  "contact_name",
  "contact_phone",
  ...OPTIONAL_FIELDS,
];

export default function RequestBloodPage() {
  // Supabase ক্লায়েন্ট কেবল দরকারের সময়ে লোড হয় (মাউন্টে auth চেক,
  // সাবমিটে RPC) — এতে ফর্মের প্রাথমিক JS বান্ডল প্রায় ৬০ kB হালকা থাকে।
  const getSupabase = useMemo(
    () => async () => {
      const { createClient } = await import("@/lib/supabase/client");
      return createClient();
    },
    [],
  );
  const lang = useLang();
  const en = lang === "en";
  const tx = (text: string) => trFor("app/request-blood", text, lang);
  const [form, setForm] = useState<Record<string, any>>({
    patient_name: "",
    blood_group: "",
    units_needed: 1,
    hospital: "",
    // Store the canonical value regardless of the display language.
    district: "সুনামগঞ্জ",
    upazila: "",
    needed_date: "",
    contact_name: "",
    contact_phone: "",
    message: "",
    hemoglobin: "",
    patient_age: "",
    patient_gender: "",
    disease: "",
    blood_component: "whole_blood",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const submission = useSubmissionLock();
  const [submitting, setSubmitting] = useState(false);
  const [posted, setPosted] = useState<PublicBloodRequest | null>(null);
  const [optionalOpen, setOptionalOpen] = useState(false);
  const [followUpEnabled, setFollowUpEnabled] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [draftRestored, setDraftRestored] = useState(false);
  // ধাপ: ০ রোগী · ১ রক্ত · ২ যোগাযোগ ও পর্যালোচনা (শেষ ধাপেই প্রকাশ)
  const [step, setStep] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getSupabase()
      .then((client) => client.auth.getUser())
      .then(({ data }) => {
        if (!cancelled) setUserId(data.user?.id ?? null);
      })
      .catch(() => {
        /* auth জানা না গেলেও ফর্ম কাজ করবে */
      });
    return () => {
      cancelled = true;
    };
  }, [getSupabase]);
  // শুধু গ্রুপ/এলাকা/তারিখ ফেরে — নাম বা ফোন কখনো সংরক্ষিত হয় না।
  useEffect(() => {
    const draft = readRequestDraft(window.sessionStorage);
    if (!hasDraftValues(draft)) return;
    setForm((current) => ({ ...current, ...draft }));
    setDraftRestored(true);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      writeRequestDraft(window.sessionStorage, form);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [form]);

  useEffect(() => {
    const search = new URLSearchParams(window.location.search);
    const group = search.get("group");
    const district = search.get("district");
    const hospital = search.get("hospital");
    if (!group && !district && !hospital) return;
    setForm((current) => ({
      ...current,
      ...(group ? { blood_group: group } : {}),
      ...(district ? { district } : {}),
      ...(hospital ? { hospital } : {}),
    }));
  }, []);

  const set = (key: string, value: unknown) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
    setServerError(null);
  };

  const focusField = (field: string) => {
    const control = document.getElementById(`request-${field}`);
    if (!control) return;
    control.focus({ preventScroll: true });
    control.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const errorMessage = (field: string) => {
    if (!errors[field]) return undefined;
    if (["blood_group", "district", "upazila"].includes(field))
      return tx("Please choose an option.");
    if (field === "units_needed") return tx("Enter between 1 and 10 units.");
    if (field === "needed_date") return tx("Choose today or a later date.");
    if (field === "contact_phone")
      return tx("Enter a valid Bangladesh mobile number.");
    if (field === "hemoglobin") return tx("Enter the hemoglobin value.");
    if (field === "patient_age") return tx("Enter an age from 0 to 120.");
    if (field === "message")
      return tx("Keep the optional note within 2,000 characters.");
    return tx("Enter at least 2 characters.");
  };

  /* পরের ধাপে যাওয়ার আগে শুধু বর্তমান ধাপের ঘর যাচাই হয়। */
  const goNext = async () => {
    setServerError(null);
    const { bloodRequestSchema, zodErrors } = await import("@/lib/validation");
    const parsed = bloodRequestSchema.safeParse(form);
    const all: Record<string, string> = parsed.success ? {} : zodErrors(parsed.error);
    const current = STEP_FIELDS[step] ?? [];
    const stepErrors = Object.fromEntries(
      Object.entries(all).filter(([field]) => current.includes(field)),
    );
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      const firstInvalid = FIELD_ORDER.find((field) => stepErrors[field]);
      if (firstInvalid) window.setTimeout(() => focusField(firstInvalid), 0);
      return;
    }
    setErrors({});
    setStep((index) => Math.min(index + 1, STEP_FIELDS.length - 1));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    // শেষ ধাপের আগে Enter চাপলে প্রকাশ না করে পরের ধাপে যায়।
    if (step < STEP_FIELDS.length - 1) {
      await goNext();
      return;
    }
    setServerError(null);
    setErrors({});
    // যাচাইয়ের স্কিমা ও zod শুধু সাবমিটের সময় লোড হয় — প্রথম বান্ডলে থাকে না।
    const { bloodRequestSchema, zodErrors } = await import("@/lib/validation");
    const parsed = bloodRequestSchema.safeParse(form);
    if (!parsed.success) {
      const nextErrors = zodErrors(parsed.error);
      setErrors(nextErrors);
      const firstInvalid = FIELD_ORDER.find((field) => nextErrors[field]);
      if (OPTIONAL_FIELDS.some((field) => nextErrors[field])) setOptionalOpen(true);
      if (firstInvalid) window.setTimeout(() => focusField(firstInvalid), 0);
      return;
    }

    if (!submission.acquire()) return;
    setSubmitting(true);
    try {
      // Keep a stable id for the ownership and follow-up flow.
      const managementToken = createManagementToken();
      const nextPromptAt = firstFollowUpAt(parsed.data.needed_date);
      const request: BloodRequest = {
        id: crypto.randomUUID(),
        patient_name: parsed.data.patient_name,
        blood_group: parsed.data.blood_group,
        units_needed: parsed.data.units_needed,
        hospital: parsed.data.hospital,
        district: parsed.data.district,
        upazila: parsed.data.upazila,
        needed_date: parsed.data.needed_date,
        contact_name: parsed.data.contact_name,
        contact_phone:
          normalizeBdPhone(parsed.data.contact_phone) ??
          parsed.data.contact_phone,
        message: parsed.data.message || null,
        hemoglobin: parsed.data.hemoglobin,
        patient_age: parsed.data.patient_age
          ? Number(parsed.data.patient_age)
          : null,
        patient_gender: parsed.data.patient_gender || null,
        disease: parsed.data.disease || null,
        blood_component: parsed.data.blood_component || "whole_blood",
        request_type: "normal",
        // Requests are public immediately; no admin approval step is required.
        status: "approved",
        requested_by: userId,
        created_at: new Date().toISOString(),
      };

      // Keep the existing atomic ownership RPC and its compatibility fallback.
      const supabase = await getSupabase();
      const rpcResult = await supabase.rpc("create_blood_request_with_access", {
        p_request: { ...request, next_prompt_at: nextPromptAt },
        p_token: managementToken,
      });
      let ownershipEnabled = !rpcResult.error;

      if (rpcResult.error?.code === "PGRST202") {
        const { error } = await supabase.from("blood_requests").insert(request);
        if (error) throw error;
        ownershipEnabled = false;
      } else if (rpcResult.error) {
        throw rpcResult.error;
      }

      if (ownershipEnabled) {
        rememberOwnedBloodRequest({
          id: request.id,
          token: managementToken,
          patientName: request.patient_name,
          bloodGroup: request.blood_group,
          createdAt: request.created_at,
          nextPromptAt,
        });
        setFollowUpEnabled(true);
      }
      clearRequestDraft(window.sessionStorage);
      setDraftRestored(false);
      setPosted(toPublicRequest(request));
      scrollToPageTop();
    } catch {
      setServerError(tx("We couldn't post the request. Please try again."));
    } finally {
      submission.release();
      setSubmitting(false);
    }
  };

  const hasErrors = Object.keys(errors).length > 0;

  /* ---- অগ্রগতি: কোন ধাপ ইতিমধ্যে পূর্ণ, কোনটি বাকি ---- */
  const patientDone = Boolean(
    form.patient_name?.trim() && form.hospital?.trim() && form.district && form.upazila,
  );
  const bloodDone = Boolean(
    form.blood_group && Number(form.units_needed) >= 1 && form.needed_date,
  );
  const contactDone = Boolean(
    form.contact_name?.trim() && normalizeBdPhone(form.contact_phone ?? ""),
  );
  const stepIndex = !patientDone ? 0 : !bloodDone ? 1 : !contactDone ? 2 : 3;
  const progressSteps = [
    { label: tx("রোগীর তথ্য"), description: tx("নাম, হাসপাতাল, এলাকা") },
    { label: tx("রক্তের তথ্য"), description: tx("গ্রুপ, ব্যাগ, তারিখ") },
    { label: tx("যোগাযোগ"), description: tx("নাম ও মোবাইল নম্বর") },
  ];

  const donorSearchHref = `/donors?group=${encodeURIComponent(form.blood_group)}&district=${encodeURIComponent(form.district)}&upazila=${encodeURIComponent(form.upazila)}`;

  if (posted) {
    return (
      <div className="container-page py-10 sm:py-16">
        <Reveal className="mx-auto max-w-2xl">
          <Card className="overflow-hidden p-6 text-center shadow-card sm:p-10">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-success-50 text-success ring-1 ring-success-200 dark:bg-success-950 dark:text-success-300 dark:ring-success-900/50">
            <Check className="h-8 w-8" aria-hidden="true" />
          </span>
          <span className="eyebrow mt-5">{tx("Request submitted")}</span>
          <h1 className="mt-3 font-display text-2xl font-bold text-ink sm:text-3xl">
            {tx("The website accepted your request submission")}
          </h1>
          <p className="mx-auto mt-3 max-w-xl leading-7 text-ink-2">
            {tx(
              "Some request details may appear in a public list. Follow-up, donor availability, and response are not guaranteed; if you want follow-up, keep the number you provided reachable.",
            )}
          </p>
          <section
            aria-labelledby="request-share-title"
            className="mt-6 rounded-2xl border border-line bg-surface-2 p-4"
          >
            <h2 id="request-share-title" className="font-bold text-ink">
              {en ? "Share it now" : "এখনই শেয়ার করুন"}
            </h2>
            <p className="mt-1 text-sm leading-6 text-ink-2">
              {en
                ? "Send it to family and local groups. The message has no phone number; people reach you through the request link."
                : "পরিবার ও এলাকার গ্রুপে পাঠান। বার্তায় আপনার ফোন নম্বর থাকে না; অনুরোধের লিংক থেকেই যোগাযোগ করা যায়।"}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <WhatsAppShare req={posted} />
              <CopyButton
                text={absoluteUrl(`/requests/${posted.id}`)}
                label={en ? "Copy request link" : "অনুরোধের লিংক কপি"}
              />
              <Link href={`/sos?request=${posted.id}`} className="btn-outline btn-sm min-h-11">
                {en ? "Create an SOS message" : "SOS বার্তা তৈরি করুন"}
              </Link>
              <a href={`tel:${site.phone}`} className="btn-outline btn-sm min-h-11">
                <Phone className="h-4 w-4" aria-hidden="true" />
                {en ? "Call the society" : "সমিতিতে কল করুন"}
              </a>
            </div>
            <Link
              href={`/requests/${posted.id}`}
              className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-brand hover:underline"
            >
              {en ? "Open your request →" : "আপনার অনুরোধ দেখুন →"}
            </Link>
          </section>
          <section
            aria-labelledby="request-next-title"
            className="mt-6 rounded-2xl border border-line bg-surface-2 p-4 text-left"
          >
            <h2 id="request-next-title" className="font-bold text-ink">
              {en ? "What happens next" : "এরপর কী হবে"}
            </h2>
            <Timeline
              className="mt-4"
              items={[
                {
                  title: en ? "Your request is listed" : "আপনার অনুরোধ তালিকায় উঠেছে",
                  description: en
                    ? "It appears on the public requests list; the phone number is never shown."
                    : "এটি প্রকাশ্য অনুরোধ-তালিকায় দেখা যাচ্ছে; ফোন নম্বর কখনো দেখানো হয় না।",
                  tone: "done",
                },
                {
                  title: en ? "Volunteers see it" : "স্বেচ্ছাসেবকেরা দেখছেন",
                  description: en
                    ? "Our volunteers check the list, but a response is not guaranteed."
                    : "আমাদের স্বেচ্ছাসেবকেরা তালিকা দেখেন, তবে সাড়া মেলার নিশ্চয়তা নেই।",
                  tone: "active",
                },
                {
                  title: en ? "You are contacted if a donor agrees" : "দাতা রাজি হলে আপনাকে জানানো হবে",
                  description: en
                    ? "Keep the number you gave reachable. For urgent care, contact the hospital directly."
                    : "যে নম্বর দিয়েছেন সেটি খোলা রাখুন। জরুরি প্রয়োজনে সরাসরি হাসপাতালে যোগাযোগ করুন।",
                  tone: "pending",
                },
              ]}
            />
          </section>
          {followUpEnabled && (
            <div className="mt-5 text-left">
              <Callout tone="brand" title={tx("Reminder")}>
                {tx(
                  "If this browser keeps the reminder, it checks while you use the site. It may ask after 6 p.m. local time on the needed date, but not before 12 hours after submission. Choosing “still looking” schedules another check about 24 hours later; dismissing snoozes it for 6 hours. No SMS is sent, and the reminder does not confirm the request status.",
                )}
              </Callout>
            </div>
          )}
          <div className="mt-7 grid gap-3 sm:grid-cols-2">
            <Link href={donorSearchHref} className="btn-primary min-h-12">
              <Droplet className="h-4 w-4" aria-hidden="true" />
              {tx("Find matching donors")}
            </Link>
            <Link href="/requests" className="btn-outline min-h-12">
              {tx("View blood requests")}
            </Link>
            </div>
          </Card>
        </Reveal>
      </div>
    );
  }

  return (
    <div className="container-page py-8 sm:py-12">
      <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0">
          <header className="rounded-2xl border border-line bg-app-hero p-5 sm:p-7">
            <span className="eyebrow">{tx("Urgent assistance")}</span>
            <h1 className="page-title mt-3">{tx("Request blood")}</h1>
            <p className="mt-3 text-base leading-7 text-ink-2">
              {tx(
                "Submit only necessary details — some request information appears in the public list.",
              )}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <a className="btn-blood min-h-11" href={`tel:+880${site.phone.replace(/^0/, "")}`}>
                {en ? `Urgent? Call now: ${site.phone}` : `জরুরি হলে এখনই ফোন করুন: ${site.phone}`}
              </a>
              <Link className="btn-outline min-h-11" href="/emergency">{en ? "Emergency contacts" : "জরুরি যোগাযোগ"}</Link>
              <Link className="btn-ghost min-h-11" href="/track">{en ? "Track an existing request →" : "আগের আবেদন খুঁজুন →"}</Link>
            </div>
          </header>

          <Card
            as="form"
            onSubmit={submit}
            // The form shows its own translated messages beside each field.
            noValidate
            className="mt-4 p-5 shadow-xs sm:p-8"
          >
            <div className="mb-6 border-b border-line pb-5">
              <ProgressSteps
                steps={progressSteps}
                current={Math.min(stepIndex, progressSteps.length - 1)}
                label={tx("অনুরোধ ফর্মের অগ্রগতি")}
              />
              <p className="mt-3 text-ui-xs text-ink-3">
                {stepIndex >= progressSteps.length
                  ? tx("সব তথ্য পূর্ণ — এখন অনুরোধ প্রকাশ করতে পারেন।")
                  : `${tx("বাকি আছে")}: ${progressSteps[stepIndex].label}`}
              </p>
            </div>
            {serverError && (
              <Callout tone="blood" title={tx("Could not post")}>
                {serverError}
              </Callout>
            )}
            {draftRestored && (
              <div
                className="mb-5 flex flex-col gap-2 rounded-2xl border border-brand-100 bg-tint/70 p-4 sm:flex-row sm:items-center sm:justify-between"
                role="status"
              >
                <p className="text-sm leading-6 text-on-tint">
                  {tx(
                    "আপনার আগের পছন্দ (গ্রুপ, এলাকা, তারিখ) ফিরিয়ে এনেছি। নাম ও ফোন সংরক্ষণ করা হয়নি।",
                  )}
                </p>
                <button
                  type="button"
                  className="btn-ghost min-h-11 shrink-0 text-sm"
                  onClick={() => {
                    clearRequestDraft(window.sessionStorage);
                    setDraftRestored(false);
                  }}
                >
                  {tx("সংরক্ষিত পছন্দ মুছুন")}
                </button>
              </div>
            )}
            <RequiredFields form={form} set={set} tx={tx} errorMessage={errorMessage} step={step} />
            {step === STEP_FIELDS.length - 1 && (
              <OptionalFields
                form={form}
                set={set}
                tx={tx}
                errorMessage={errorMessage}
                open={optionalOpen}
                onToggle={setOptionalOpen}
              />
            )}

            {step === STEP_FIELDS.length - 1 && (
            <Reveal className="mt-6">
              <Callout tone="warning" title={tx("Treat as public")}>
                {tx(
                  "Treat request details as public: the patient's name, the contact name and your note are visible to everyone. Submit only what is necessary and never put phone numbers, private medical details or other sensitive information in the note.",
                )}
              </Callout>
            </Reveal>
            )}

            {hasErrors && (
              <Callout tone="blood" title={tx("Please fix")}>
                {tx("Please review the highlighted fields.")}
              </Callout>
            )}

            {/* মোবাইলে সাবমিট বোতাম সবসময় হাতের কাছে — স্ক্রল করতে হয় না। */}
            <div className="sticky bottom-3 z-10 mt-6 flex flex-col-reverse gap-3 rounded-2xl border border-line bg-surface/95 p-3 shadow-card backdrop-blur sm:static sm:border-0 sm:bg-transparent sm:p-0 sm:pt-5 sm:shadow-none">
              {step > 0 ? (
                <button
                  type="button"
                  className="btn-ghost min-h-11 justify-center sm:justify-start"
                  onClick={() => {
                    setErrors({});
                    setStep((index) => Math.max(index - 1, 0));
                  }}
                >
                  {en ? "Back" : "আগে"}
                </button>
              ) : (
                <Link
                  href="/"
                  className="btn-ghost min-h-11 justify-center sm:justify-start"
                >
                  {tx("Cancel")}
                </Link>
              )}
              {step < STEP_FIELDS.length - 1 ? (
                <button
                  type="button"
                  className="btn-blood min-h-12 w-full sm:w-auto"
                  onClick={() => void goNext()}
                >
                  {en ? "Next" : "পরবর্তী"}
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-blood min-h-12 w-full sm:w-auto"
                >
                  <Droplet className="h-4 w-4" aria-hidden="true" />
                  {submitting ? tx("Posting…") : tx("Publish request")}
                </button>
              )}
            </div>
          </Card>
        </div>

        <aside className="min-w-0">
          <div className="lg:sticky lg:top-24">
            <Reveal>
              <RequestPreview form={form} />
            </Reveal>
          </div>
        </aside>
      </div>
    </div>
  );
}
