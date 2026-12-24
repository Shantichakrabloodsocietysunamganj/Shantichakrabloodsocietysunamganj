"use client";

import { useSubmissionLock } from "@/lib/useSubmissionLock";

import {
  cloneElement,
  isValidElement,
  useEffect,
  useMemo,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Droplet,
  LockKeyhole,
  Phone,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { BLOOD_GROUPS, DISTRICTS, upazilasOf } from "@/data/constants";
import { scrollToPageTop } from "@/lib/motion";
import {
  createManagementToken,
  firstFollowUpAt,
  rememberOwnedBloodRequest,
} from "@/lib/requestOwnership";
import type { BloodRequest, PublicBloodRequest } from "@/lib/types";
import { useLang, useTr } from "@/lib/useLang";
import { bloodRequestSchema, zodErrors } from "@/lib/validation";
import { normalizeBdPhone } from "@/lib/phone";
import { fmtDateOnly, todayDateOnly } from "@/lib/date";
import CopyButton from "@/components/CopyButton";
import WhatsAppShare from "@/components/WhatsAppShare";
import { absoluteUrl } from "@/lib/site-url";
import { site } from "@/data/site";
import { toPublicRequest } from "@/lib/sanitize";

import { trFor } from "@/lib/i18n";
import { numLocaleOf } from "@/lib/format";
import { StepContact, StepMedical, StepPatient } from "./RequestSteps";
const STEP_FIELDS = [
  [
    "patient_name",
    "blood_group",
    "units_needed",
    "hospital",
    "district",
    "upazila",
    "needed_date",
  ],
  ["contact_name", "contact_phone", "message"],
  ["hemoglobin", "patient_age", "patient_gender", "disease", "blood_component"],
];

export default function RequestBloodPage() {
  const { t: tr } = useTr();
  const supabase = useMemo(() => createClient(), []);
  const lang = useLang();
  const en = lang === "en";
  const tx = (text: string) => trFor("app/request-blood", text, lang);
  const locale = numLocaleOf(lang);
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
  const [step, setStep] = useState(0);
  const [followUpEnabled, setFollowUpEnabled] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth
      .getUser()
      .then(({ data }) => setUserId(data.user?.id ?? null));
  }, [supabase]);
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
    if (field === "message")
      return tx("Keep the optional note within 2,000 characters.");
    return tx("Enter at least 2 characters.");
  };

  const validateStep = (currentStep: number) => {
    const allowed = STEP_FIELDS[currentStep] ?? [];
    const result = bloodRequestSchema.safeParse(form);
    const nextErrors: Record<string, string> = {};
    if (!result.success) {
      for (const issue of result.error.issues) {
        const field = String(issue.path[0] ?? "form");
        if (allowed.includes(field)) nextErrors[field] = issue.message;
      }
    }
    setErrors(nextErrors);
    const firstInvalid = allowed.find((field) => nextErrors[field]);
    if (firstInvalid) {
      window.requestAnimationFrame(() => focusField(firstInvalid));
      return false;
    }
    return true;
  };

  const moveToStep = (nextStep: number) => {
    const target = Math.min(STEP_FIELDS.length - 1, Math.max(0, nextStep));
    setStep(target);
    setErrors({});
    setServerError(null);
    scrollToPageTop();
    // each step's heading has its own id (request-step-1-title, …) so screen
    // readers hear the new step announced; focus it after the re-render
    window.setTimeout(
      () =>
        document
          .getElementById(`request-step-${target + 1}-title`)
          ?.focus({ preventScroll: true }),
      0,
    );
  };

  const goNext = () => {
    if (validateStep(step)) moveToStep(step + 1);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setServerError(null);
    if (step < STEP_FIELDS.length - 1) {
      goNext();
      return;
    }

    setErrors({});
    const parsed = bloodRequestSchema.safeParse(form);
    if (!parsed.success) {
      const nextErrors = zodErrors(parsed.error);
      setErrors(nextErrors);
      const firstInvalid = Object.keys(nextErrors)[0];
      const invalidStep = STEP_FIELDS.findIndex((fields) =>
        fields.includes(firstInvalid),
      );
      if (invalidStep >= 0) setStep(invalidStep);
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
        hemoglobin: parsed.data.hemoglobin || null,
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
      setPosted(toPublicRequest(request));
      scrollToPageTop();
    } catch {
      setServerError(tx("We couldn't post the request. Please try again."));
    } finally {
      submission.release();
      setSubmitting(false);
    }
  };

  const steps = [
    {
      title: tx("Request"),
      description: tx("Patient and hospital:"),
    },
    {
      title: tx("Contact"),
      description: tx("How the team can reach you"),
    },
    {
      title: tx("Details"),
      description: tx("Medical information and review"),
    },
  ];
  const visibleErrorCount = (STEP_FIELDS[step] ?? []).filter(
    (field) => errors[field],
  ).length;
  const donorSearchHref = `/donors?group=${encodeURIComponent(form.blood_group)}&district=${encodeURIComponent(form.district)}&upazila=${encodeURIComponent(form.upazila)}`;

  if (posted) {
    return (
      <div className="container-page py-10 sm:py-16">
        <div className="border border-line bg-surface shadow-xs mx-auto max-w-2xl rounded-2xl p-6 text-center shadow-sm sm:p-10">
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
          {followUpEnabled && (
            <p className="mt-5 rounded-2xl bg-tint p-4 text-sm leading-6 text-on-tint">
              {tx(
                "If this browser keeps the reminder, it checks while you use the site. It may ask after 6 p.m. local time on the needed date, but not before 12 hours after submission. Choosing “still looking” schedules another check about 24 hours later; dismissing snoozes it for 6 hours. No SMS is sent, and the reminder does not confirm the request status.",
              )}
            </p>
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
        </div>
      </div>
    );
  }

  return (
    <div className="container-page py-8 sm:py-12">
      <div className="mx-auto max-w-4xl">
        <header className="rounded-2xl border border-line bg-app-hero p-5 sm:p-7">
          <span className="eyebrow">{tx("Urgent assistance")}</span>
          <h1 className="page-title mt-3">{tx("Request blood")}</h1>
          <p className="mt-3 text-base leading-7 text-ink-2">
            {tx(
              "Submit only necessary details — some request information appears in the public list.",
            )}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link className="btn-outline min-h-11" href="/emergency">{en ? "Emergency contacts" : "জরুরি যোগাযোগ"}</Link>
            <Link className="btn-ghost min-h-11" href="/track">{en ? "Track an existing request →" : "আগের আবেদন খুঁজুন →"}</Link>
          </div>
        </header>

        <aside className="mt-6 flex items-start gap-3 rounded-2xl border border-brand-100 bg-tint/70 p-4">
          <LockKeyhole
            className="mt-0.5 h-5 w-5 shrink-0 text-brand"
            aria-hidden="true"
          />
          <p className="text-sm leading-6 text-ink-2">
            {tx(
              "Treat request details as public: the patient's name, the contact name and your note are visible to everyone. Submit only what is necessary and never put phone numbers, private medical details or other sensitive information in the note.",
            )}
          </p>
        </aside>

        <div className="border border-line bg-surface shadow-xs mt-6 rounded-2xl p-4 shadow-sm sm:p-6">
          <p role="status" className="mb-3 text-sm font-semibold text-ink-2">{en ? "Step" : "ধাপ"} {(step+1).toLocaleString(locale)}/{steps.length.toLocaleString(locale)} · {steps[step].title}</p>
          <ol
            className="grid grid-cols-3 gap-2"
            aria-label={tx("Request steps")}
          >
            {steps.map((item, index) => {
              const current = index === step;
              const complete = index < step;
              return (
                <li
                  key={item.title}
                  aria-current={current ? "step" : undefined}
                  className={`min-w-0 rounded-2xl border p-2.5 sm:p-3 ${current ? "border-brand-300 bg-tint " : "border-line bg-surface "}`}
                >
                  <div className="flex flex-col items-center gap-2 sm:flex-row">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${complete ? "bg-success-600 text-white" : current ? "bg-brand-700 text-white" : "bg-surface-2 text-ink-2 "}`}
                    >
                      {complete ? (
                        <Check className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        index + 1
                      )}
                    </span>
                    <span
                      className={`min-w-0 break-words text-center text-xs font-bold sm:text-left sm:text-sm ${current ? "text-brand " : "text-ink-2"}`}
                    >
                      {item.title}
                    </span>
                  </div>
                  <p className="mt-2 hidden text-xs text-ink-3 sm:block">
                    {item.description}
                  </p>
                </li>
              );
            })}
          </ol>
          <div
            className="mt-4 h-1.5 overflow-hidden rounded-full bg-surface-2"
            role="progressbar"
            aria-label={tx("Request form progress")}
            aria-valuemin={1}
            aria-valuemax={steps.length}
            aria-valuenow={step + 1}
          >
            <div
              className="h-full rounded-full bg-brand-600 transition-all"
              style={{ width: `${((step + 1) / steps.length) * 100}%` }}
            />
          </div>
        </div>

        <form
          onSubmit={submit}
          className="border border-line bg-surface shadow-xs mt-4 rounded-2xl p-5 shadow-sm sm:p-8"
        >
          {serverError && (
            <div
              className="mb-5 rounded-2xl border border-blood-200 bg-blood-50 dark:bg-blood-950 p-4 text-sm font-semibold text-blood dark:text-blood-300"
              role="alert"
            >
              {serverError}
            </div>
          )}
          <StepPatient
            step={step}
            form={form}
            set={set}
            tx={tx}
            en={en}
            locale={locale}
            errorMessage={errorMessage}
          />
          <StepContact
            step={step}
            form={form}
            set={set}
            tx={tx}
            en={en}
            locale={locale}
            errorMessage={errorMessage}
          />
          <StepMedical
            step={step}
            form={form}
            set={set}
            tx={tx}
            en={en}
            locale={locale}
            errorMessage={errorMessage}
            onEditDetails={() => moveToStep(0)}
          />

          {visibleErrorCount > 0 && (
            <div
              className="mb-5 rounded-2xl border border-blood-200 bg-blood-50 dark:bg-blood-950 p-4 text-sm font-semibold text-blood dark:text-blood-300 dark:border-blood-800"
              role="alert"
            >
              {tx("Please review the highlighted fields.")}
            </div>
          )}




          <div className="mt-8 flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
            <Link
              href="/"
              className="btn-ghost min-h-11 justify-center sm:justify-start"
            >
              {tx("Cancel")}
            </Link>
            <div className="flex flex-col-reverse gap-3 sm:flex-row">
              {step > 0 && (
                <button
                  type="button"
                  onClick={() => moveToStep(step - 1)}
                  className="btn-outline min-h-12 w-full sm:w-auto"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  {tx("Back")}
                </button>
              )}
              {step < STEP_FIELDS.length - 1 ? (
                // The two buttons need separate keys. Sharing one DOM node, the
                // click on "Continue" turned it into the submit button midway
                // and published the request before the review step was seen.
                <button
                  key="continue"
                  type="button"
                  onClick={goNext}
                  className="btn-primary min-h-12 w-full sm:w-auto"
                >
                  {tx("Continue")}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <button
                  key="publish"
                  type="submit"
                  disabled={submitting}
                  className="btn-blood min-h-12 w-full sm:w-auto"
                >
                  <Droplet className="h-4 w-4" aria-hidden="true" />
                  {submitting ? tx("Posting…") : tx("Publish request")}
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({
  name,
  label,
  error,
  help,
  children,
}: {
  name: string;
  label: string;
  error?: string;
  help?: string;
  children: ReactNode;
}) {
  const controlId = `request-${name}`;
  const errorId = `${controlId}-error`;
  const helpId = `${controlId}-help`;
  const describedBy =
    [help ? helpId : "", error ? errorId : ""].filter(Boolean).join(" ") ||
    undefined;
  const control = isValidElement(children)
    ? cloneElement(children as ReactElement<Record<string, unknown>>, {
        id: controlId,
        name,
        "aria-invalid": Boolean(error),
        "aria-describedby": describedBy,
      })
    : children;

  return (
    <div id={`field-${name}`}>
      <label htmlFor={controlId} className="label">
        {label}
      </label>
      {control}
      {help && (
        <p id={helpId} className="mt-1.5 text-xs leading-5 text-ink-3">
          {help}
        </p>
      )}
      {error && (
        <p
          id={errorId}
          className="mt-1.5 text-xs font-semibold text-blood"
          role="alert"
        >
          {error}
        </p>
      )}
    </div>
  );
}
