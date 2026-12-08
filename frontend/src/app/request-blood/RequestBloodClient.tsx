"use client";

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
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { BLOOD_GROUPS, DISTRICTS, upazilasOf } from "@/data/constants";
import { scrollToPageTop } from "@/lib/motion";
import { rememberRecentlyPostedRequest } from "@/lib/useLiveRequests";
import {
  createManagementToken,
  firstFollowUpAt,
  rememberOwnedBloodRequest,
} from "@/lib/requestOwnership";
import type { BloodRequest } from "@/lib/types";
import { useLang, useTr } from "@/lib/useLang";
import { bloodRequestSchema, zodErrors } from "@/lib/validation";
import { normalizeBdPhone } from "@/lib/phone";
import { fmtDateOnly, todayDateOnly } from "@/lib/date";
import BloodGroupBadge from "@/components/BloodGroupBadge";

import { trFor } from "@/lib/i18n";
import { numLocaleOf } from "@/lib/format";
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
    district: tx("সুনামগঞ্জ"),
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
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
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
    if (field === "hemoglobin") return tx("Enter the hemoglobin value.");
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
    setStep(Math.min(STEP_FIELDS.length - 1, Math.max(0, nextStep)));
    setErrors({});
    setServerError(null);
    scrollToPageTop();
    window.setTimeout(
      () =>
        document
          .getElementById("request-step-title")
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

    setSubmitting(true);
    try {
      // Supplying the id and status ourselves lets us carry this exact row to
      // the public list without changing existing request creation behavior.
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

      rememberRecentlyPostedRequest(request);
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
      setDone(true);
      scrollToPageTop();
    } catch {
      setServerError(tx("We couldn't post the request. Please try again."));
    } finally {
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

  if (done) {
    return (
      <div className="container-page py-10 sm:py-16">
        <div className="border border-line bg-surface shadow-xs mx-auto max-w-2xl rounded-2xl p-6 text-center shadow-sm sm:p-10">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-success-50 text-success-700 /30">
            <Check className="h-8 w-8" aria-hidden="true" />
          </span>
          <span className="eyebrow mt-5">{tx("Request submitted")}</span>
          <h1 className="mt-3 font-display text-2xl font-bold text-ink sm:text-3xl">
            {tx("Your request is now posted")}
          </h1>
          <p className="mx-auto mt-3 max-w-xl leading-7 text-ink-2">
            {tx(
              "The public request list can help donors find the details they need. Please keep your phone available for follow-up.",
            )}
          </p>
          {followUpEnabled && (
            <p className="mt-5 rounded-2xl bg-tint p-4 text-sm leading-6 text-brand-800">
              {tx(
                "After the needed date, this browser will ask whether you received blood.",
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
        <header className="max-w-3xl">
          <span className="eyebrow">{tx("Urgent assistance")}</span>
          <h1 className="page-title mt-3">{tx("Request blood")}</h1>
          <p className="mt-3 text-base leading-7 text-ink-2">
            {tx(
              "Share the essential details in a few clear steps. The request is published as soon as you submit.",
            )}
          </p>
        </header>

        <aside className="mt-6 flex items-start gap-3 rounded-2xl border border-brand-100 bg-tint/70 p-4">
          <LockKeyhole
            className="mt-0.5 h-5 w-5 shrink-0 text-brand-700"
            aria-hidden="true"
          />
          <p className="text-sm leading-6 text-ink-2">
            {tx(
              "The request list may show the patient's name, blood group, units, hospital, area, needed date, contact name, and optional note. Phone number and medical fields are not part of the public request feed. Do not put private details in the optional note.",
            )}
          </p>
        </aside>

        <div className="border border-line bg-surface shadow-xs mt-6 rounded-2xl p-4 shadow-sm sm:p-6">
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
                  <div className="flex items-center gap-2">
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
                      className={`min-w-0 truncate text-xs font-bold sm:text-sm ${current ? "text-brand-800 " : "text-ink-2"}`}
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
              className="mb-5 rounded-2xl border border-blood-200 bg-blood-50 p-4 text-sm font-semibold text-blood-700"
              role="alert"
            >
              {serverError}
            </div>
          )}
          {visibleErrorCount > 0 && (
            <div
              className="mb-5 rounded-2xl border border-blood-200 bg-blood-50 p-4 text-sm font-semibold text-blood-700 dark:border-blood-800"
              role="alert"
            >
              {tx("Please review the highlighted fields.")}
            </div>
          )}

          {step === 0 && (
            <section aria-labelledby="request-step-title">
              <div className="mb-6">
                <h2
                  id="request-step-title"
                  tabIndex={-1}
                  className="font-display text-xl font-bold text-ink focus:outline-none sm:text-2xl"
                >
                  {tx("Patient and hospital:")}
                </h2>
                <p className="mt-2 text-sm leading-6 text-ink-2">
                  {tx("Tell donors what is needed and where.")}
                </p>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field
                  name="patient_name"
                  label={tx("Patient name *")}
                  error={errorMessage("patient_name")}
                >
                  <input
                    autoComplete="off"
                    className="input min-h-12"
                    value={form.patient_name}
                    onChange={(event) =>
                      set("patient_name", event.target.value)
                    }
                  />
                </Field>
                <Field
                  name="blood_group"
                  label={tx("Blood group *")}
                  error={errorMessage("blood_group")}
                >
                  <select
                    className="input min-h-12"
                    value={form.blood_group}
                    onChange={(event) => set("blood_group", event.target.value)}
                  >
                    <option value="">{tx("Choose a group")}</option>
                    {BLOOD_GROUPS.map((bloodGroup) => (
                      <option key={bloodGroup} value={bloodGroup}>
                        {bloodGroup}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field
                  name="units_needed"
                  label={tx("Units needed *")}
                  error={errorMessage("units_needed")}
                >
                  <input
                    type="number"
                    min={1}
                    max={10}
                    inputMode="numeric"
                    className="input min-h-12"
                    value={form.units_needed}
                    onChange={(event) =>
                      set("units_needed", event.target.value)
                    }
                  />
                </Field>
                <Field
                  name="hospital"
                  label={tx("Hospital *")}
                  error={errorMessage("hospital")}
                >
                  <input
                    autoComplete="organization"
                    className="input min-h-12"
                    value={form.hospital}
                    onChange={(event) => set("hospital", event.target.value)}
                  />
                </Field>
                <Field
                  name="district"
                  label={tx("District *")}
                  error={errorMessage("district")}
                >
                  <select
                    className="input min-h-12"
                    value={form.district}
                    onChange={(event) => {
                      set("district", event.target.value);
                      set("upazila", "");
                    }}
                  >
                    <option value="">{tx("Choose a district")}</option>
                    {DISTRICTS.map((district) => (
                      <option key={district} value={district}>
                        {tx(district)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field
                  name="upazila"
                  label={tx("Upazila *")}
                  error={errorMessage("upazila")}
                >
                  <select
                    className="input min-h-12"
                    value={form.upazila}
                    onChange={(event) => set("upazila", event.target.value)}
                  >
                    <option value="">{tx("Choose an upazila")}</option>
                    {upazilasOf(form.district).map((upazila) => (
                      <option key={upazila} value={upazila}>
                        {tx(upazila)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field
                  name="needed_date"
                  label={tx("Date blood is needed *")}
                  error={errorMessage("needed_date")}
                >
                  <input
                    type="date"
                    min={todayDateOnly()}
                    className="input min-h-12"
                    value={form.needed_date}
                    onChange={(event) => set("needed_date", event.target.value)}
                  />
                </Field>
              </div>
            </section>
          )}

          {step === 1 && (
            <section aria-labelledby="request-step-title">
              <div className="mb-6">
                <h2
                  id="request-step-title"
                  tabIndex={-1}
                  className="font-display text-xl font-bold text-ink focus:outline-none sm:text-2xl"
                >
                  {tx("Contact details")}
                </h2>
                <p className="mt-2 text-sm leading-6 text-ink-2">
                  {tx("Provide a contact so the organization can follow up.")}
                </p>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field
                  name="contact_name"
                  label={tx("Contact person's name *")}
                  error={errorMessage("contact_name")}
                >
                  <input
                    autoComplete="name"
                    className="input min-h-12"
                    value={form.contact_name}
                    onChange={(event) =>
                      set("contact_name", event.target.value)
                    }
                  />
                </Field>
                <Field
                  name="contact_phone"
                  label={tx("Contact mobile *")}
                  error={errorMessage("contact_phone")}
                  help={tx(
                    "This number is protected and is not included in the public request feed.",
                  )}
                >
                  <input
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    className="input min-h-12"
                    value={form.contact_phone}
                    onChange={(event) =>
                      set("contact_phone", event.target.value)
                    }
                    placeholder="01XXXXXXXXX"
                  />
                </Field>
                <div className="sm:col-span-2">
                  <Field
                    name="message"
                    label={tx("Additional note (optional)")}
                    error={errorMessage("message")}
                    help={tx(
                      "This note may be visible publicly. Do not include phone numbers or private medical details.",
                    )}
                  >
                    <textarea
                      maxLength={2000}
                      className="input min-h-28 resize-y"
                      value={form.message}
                      onChange={(event) => set("message", event.target.value)}
                    />
                  </Field>
                </div>
              </div>
            </section>
          )}

          {step === 2 && (
            <section aria-labelledby="request-step-title">
              <div className="mb-6">
                <h2
                  id="request-step-title"
                  tabIndex={-1}
                  className="font-display text-xl font-bold text-ink focus:outline-none sm:text-2xl"
                >
                  {tx("Medical details and review")}
                </h2>
                <p className="mt-2 text-sm leading-6 text-ink-2">
                  {tx(
                    "These details can help the team understand the request.",
                  )}
                </p>
              </div>

              <div className="mb-6 rounded-2xl border border-line bg-surface-2 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="break-words font-bold text-ink">
                      {tx("Public request details")}
                    </h3>
                    <p className="mt-1 break-words text-sm text-ink-2">
                      {form.patient_name} · {form.hospital}
                    </p>
                    <p className="mt-1 text-sm text-ink-3">
                      {tx(form.district)} · {tx(form.upazila)} ·{" "}
                      {form.needed_date
                        ? fmtDateOnly(form.needed_date, locale)
                        : "—"}
                    </p>
                  </div>
                  <BloodGroupBadge group={form.blood_group || "—"} size="sm" />
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                  <p className="text-sm text-ink-2">
                    {en
                      ? `${form.units_needed} unit${Number(form.units_needed) === 1 ? "" : "s"} requested`
                      : `${Number(form.units_needed).toLocaleString("bn-BD")} ইউনিটের অনুরোধ`}
                  </p>
                  <button
                    type="button"
                    onClick={() => moveToStep(0)}
                    className="focus-ring inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-brand-700 hover:bg-tint"
                  >
                    {tx("Edit request details")}
                  </button>
                </div>
              </div>

              <aside className="mb-6 flex items-start gap-3 rounded-2xl border border-brand-100 bg-tint/70 p-4">
                <LockKeyhole
                  className="mt-0.5 h-5 w-5 shrink-0 text-brand-700"
                  aria-hidden="true"
                />
                <p className="text-sm leading-6 text-ink-2">
                  {tx(
                    "Hemoglobin, age, gender, condition, and phone are not part of the public request feed. The optional note from the previous step may be public.",
                  )}
                </p>
              </aside>

              <div className="grid gap-5 sm:grid-cols-2">
                <Field
                  name="hemoglobin"
                  label={tx("Hemoglobin (g/dL) *")}
                  error={errorMessage("hemoglobin")}
                >
                  <input
                    inputMode="decimal"
                    className="input min-h-12"
                    placeholder={tx("e.g. 7.5")}
                    value={form.hemoglobin}
                    onChange={(event) => set("hemoglobin", event.target.value)}
                  />
                </Field>
                <Field
                  name="patient_age"
                  label={tx("Patient age (optional)")}
                  error={errorMessage("patient_age")}
                >
                  <input
                    type="number"
                    min={0}
                    max={120}
                    inputMode="numeric"
                    className="input min-h-12"
                    value={form.patient_age}
                    onChange={(event) => set("patient_age", event.target.value)}
                  />
                </Field>
                <Field
                  name="patient_gender"
                  label={tx("Patient gender (optional)")}
                  error={errorMessage("patient_gender")}
                >
                  <select
                    className="input min-h-12"
                    value={form.patient_gender}
                    onChange={(event) =>
                      set("patient_gender", event.target.value)
                    }
                  >
                    <option value="">{tx("Prefer not to say")}</option>
                    <option value="পুরুষ">{tx("Male")}</option>
                    <option value="নারী">{tx("Female")}</option>
                    <option value="অন্যান্য">{tx("Other")}</option>
                  </select>
                </Field>
                <Field
                  name="disease"
                  label={tx("Condition / disease (optional)")}
                  error={errorMessage("disease")}
                >
                  <input
                    maxLength={500}
                    className="input min-h-12"
                    placeholder={tx("Only if relevant")}
                    value={form.disease}
                    onChange={(event) => set("disease", event.target.value)}
                  />
                </Field>
                <Field
                  name="blood_component"
                  label={tx("Component needed")}
                  error={errorMessage("blood_component")}
                >
                  <select
                    className="input min-h-12"
                    value={form.blood_component}
                    onChange={(event) =>
                      set("blood_component", event.target.value)
                    }
                  >
                    <option value="whole_blood">{tx("Whole blood")}</option>
                    <option value="platelets">{tx("Platelets")}</option>
                    <option value="plasma">{tx("Plasma")}</option>
                  </select>
                </Field>
              </div>
            </section>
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
                <button
                  type="button"
                  onClick={goNext}
                  className="btn-primary min-h-12 w-full sm:w-auto"
                >
                  {tx("Continue")}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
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
          className="mt-1.5 text-xs font-semibold text-blood-700"
          role="alert"
        >
          {error}
        </p>
      )}
    </div>
  );
}
