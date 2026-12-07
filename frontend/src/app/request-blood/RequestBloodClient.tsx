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
import { ArrowLeft, ArrowRight, Check, Droplet, LockKeyhole } from "lucide-react";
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

const STEP_FIELDS = [
  ["patient_name", "blood_group", "units_needed", "hospital", "district", "upazila", "needed_date"],
  ["contact_name", "contact_phone", "message"],
  ["hemoglobin", "patient_age", "patient_gender", "disease", "blood_component"],
];

export default function RequestBloodPage() {
  const { t: tx } = useTr();
  const supabase = useMemo(() => createClient(), []);
  const lang = useLang();
  const en = lang === "en";
  const locale = en ? "en-US" : "bn-BD";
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
    supabase.auth.getUser().then(({ data }) => setUserId(data.user?.id ?? null));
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
      return en ? "Please choose an option." : "অনুগ্রহ করে একটি অপশন বেছে নিন।";
    if (field === "units_needed")
      return en ? "Enter between 1 and 10 units." : "১ থেকে ১০ ইউনিটের মধ্যে লিখুন।";
    if (field === "needed_date")
      return en ? "Choose today or a later date." : "আজ অথবা পরের কোনো তারিখ বেছে নিন।";
    if (field === "contact_phone")
      return en ? "Enter a valid Bangladesh mobile number." : "সঠিক বাংলাদেশি মোবাইল নম্বর দিন।";
    if (field === "hemoglobin")
      return en ? "Enter the hemoglobin value." : "হিমোগ্লোবিনের মান লিখুন।";
    if (field === "message")
      return en
        ? "Keep the optional note within 2,000 characters."
        : "ঐচ্ছিক বিবরণ ২,০০০ অক্ষরের মধ্যে রাখুন।";
    return en ? "Enter at least 2 characters." : "কমপক্ষে ২টি অক্ষর লিখুন।";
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
      () => document.getElementById("request-step-title")?.focus({ preventScroll: true }),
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
      const invalidStep = STEP_FIELDS.findIndex((fields) => fields.includes(firstInvalid));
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
        contact_phone: normalizeBdPhone(parsed.data.contact_phone) ?? parsed.data.contact_phone,
        message: parsed.data.message || null,
        hemoglobin: parsed.data.hemoglobin,
        patient_age: parsed.data.patient_age ? Number(parsed.data.patient_age) : null,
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
      setServerError(
        en
          ? "We couldn't post the request. Please try again."
          : "অনুরোধটি পোস্ট করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const steps = [
    {
      title: en ? "Request" : "রক্তের তথ্য",
      description: en ? "Patient and hospital" : "রোগী ও হাসপাতাল",
    },
    {
      title: en ? "Contact" : "যোগাযোগ",
      description: en ? "How the team can reach you" : "আপনার সাথে যোগাযোগ",
    },
    {
      title: en ? "Details" : "পর্যালোচনা",
      description: en ? "Medical information and review" : "চিকিৎসা তথ্য ও যাচাই",
    },
  ];
  const visibleErrorCount = (STEP_FIELDS[step] ?? []).filter((field) => errors[field]).length;
  const donorSearchHref = `/donors?group=${encodeURIComponent(form.blood_group)}&district=${encodeURIComponent(form.district)}&upazila=${encodeURIComponent(form.upazila)}`;

  if (done) {
    return (
      <div className="container-page py-10 sm:py-16">
        <div className="border border-line bg-surface shadow-xs mx-auto max-w-2xl rounded-3xl p-6 text-center shadow-sm sm:p-10">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-success-50 text-success-700 /30">
            <Check className="h-8 w-8" aria-hidden="true" />
          </span>
          <span className="eyebrow mt-5">{en ? "Request submitted" : "অনুরোধ জমা হয়েছে"}</span>
          <h1 className="mt-3 font-display text-2xl font-bold text-ink sm:text-3xl">
            {en ? "Your request is now posted" : "আপনার অনুরোধটি প্রকাশ করা হয়েছে"}
          </h1>
          <p className="mx-auto mt-3 max-w-xl leading-7 text-ink-2">
            {en
              ? "The public request list can help donors find the details they need. Please keep your phone available for follow-up."
              : "প্রকাশ্য অনুরোধ তালিকা থেকে দাতারা প্রয়োজনীয় তথ্য দেখতে পারবেন। যোগাযোগের জন্য আপনার ফোন চালু রাখুন।"}
          </p>
          {followUpEnabled && (
            <p className="mt-5 rounded-2xl bg-tint p-4 text-sm leading-6 text-brand-800">
              {en
                ? "After the needed date, this browser will ask whether you received blood."
                : "রক্ত লাগার তারিখের পর এই ব্রাউজারে জানতে চাওয়া হবে আপনি রক্ত পেয়েছেন কি না।"}
            </p>
          )}
          <div className="mt-7 grid gap-3 sm:grid-cols-2">
            <Link href={donorSearchHref} className="btn-primary min-h-12">
              <Droplet className="h-4 w-4" aria-hidden="true" />
              {en ? "Find matching donors" : "মিল থাকা রক্তদাতা খুঁজুন"}
            </Link>
            <Link href="/requests" className="btn-outline min-h-12">
              {en ? "View blood requests" : "অনুরোধের তালিকা দেখুন"}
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
          <span className="eyebrow">{en ? "Urgent assistance" : "জরুরি রক্তসেবা"}</span>
          <h1 className="page-title mt-3">{en ? "Request blood" : "রক্তের অনুরোধ করুন"}</h1>
          <p className="mt-3 text-base leading-7 text-ink-2">
            {en
              ? "Share the essential details in a few clear steps. The request is published as soon as you submit."
              : "কয়েকটি সহজ ধাপে প্রয়োজনীয় তথ্য দিন। জমা দেওয়ার সঙ্গে সঙ্গেই অনুরোধটি প্রকাশ করা হয়।"}
          </p>
        </header>

        <aside className="mt-6 flex items-start gap-3 rounded-2xl border border-brand-100 bg-tint/70 p-4">
          <LockKeyhole className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />
          <p className="text-sm leading-6 text-ink-2">
            {en
              ? "The request list may show the patient's name, blood group, units, hospital, area, needed date, contact name, and optional note. Phone number and medical fields are not part of the public request feed. Do not put private details in the optional note."
              : "অনুরোধের তালিকায় রোগীর নাম, রক্তের গ্রুপ, ইউনিট, হাসপাতাল, এলাকা, তারিখ, যোগাযোগের নাম ও ঐচ্ছিক বিবরণ দেখা যেতে পারে। ফোন নম্বর ও চিকিৎসা-তথ্য প্রকাশ্য অনুরোধ ফিডে থাকে না। ঐচ্ছিক বিবরণে ব্যক্তিগত তথ্য দেবেন না।"}
          </p>
        </aside>

        <div className="border border-line bg-surface shadow-xs mt-6 rounded-3xl p-4 shadow-sm sm:p-6">
          <ol className="grid grid-cols-3 gap-2" aria-label={en ? "Request steps" : "অনুরোধের ধাপ"}>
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
                      {complete ? <Check className="h-4 w-4" aria-hidden="true" /> : index + 1}
                    </span>
                    <span
                      className={`min-w-0 truncate text-xs font-bold sm:text-sm ${current ? "text-brand-800 " : "text-ink-2"}`}
                    >
                      {item.title}
                    </span>
                  </div>
                  <p className="mt-2 hidden text-xs text-ink-3 sm:block">{item.description}</p>
                </li>
              );
            })}
          </ol>
          <div
            className="mt-4 h-1.5 overflow-hidden rounded-full bg-surface-2"
            role="progressbar"
            aria-label={en ? "Request form progress" : "অনুরোধ ফর্মের অগ্রগতি"}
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
          className="border border-line bg-surface shadow-xs mt-4 rounded-3xl p-5 shadow-sm sm:p-8"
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
              {en
                ? "Please review the highlighted fields."
                : "চিহ্নিত তথ্যগুলো যাচাই করে ঠিক করুন।"}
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
                  {en ? "Patient and hospital" : "রোগী ও হাসপাতালের তথ্য"}
                </h2>
                <p className="mt-2 text-sm leading-6 text-ink-2">
                  {en
                    ? "Tell donors what is needed and where."
                    : "কী রক্ত দরকার এবং কোথায় দরকার—তা জানান।"}
                </p>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field
                  name="patient_name"
                  label={en ? "Patient name *" : "রোগীর নাম *"}
                  error={errorMessage("patient_name")}
                >
                  <input
                    autoComplete="off"
                    className="input min-h-12"
                    value={form.patient_name}
                    onChange={(event) => set("patient_name", event.target.value)}
                  />
                </Field>
                <Field
                  name="blood_group"
                  label={en ? "Blood group *" : "রক্তের গ্রুপ *"}
                  error={errorMessage("blood_group")}
                >
                  <select
                    className="input min-h-12"
                    value={form.blood_group}
                    onChange={(event) => set("blood_group", event.target.value)}
                  >
                    <option value="">{en ? "Choose a group" : "গ্রুপ বেছে নিন"}</option>
                    {BLOOD_GROUPS.map((bloodGroup) => (
                      <option key={bloodGroup} value={bloodGroup}>
                        {bloodGroup}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field
                  name="units_needed"
                  label={en ? "Units needed *" : "প্রয়োজনীয় ইউনিট *"}
                  error={errorMessage("units_needed")}
                >
                  <input
                    type="number"
                    min={1}
                    max={10}
                    inputMode="numeric"
                    className="input min-h-12"
                    value={form.units_needed}
                    onChange={(event) => set("units_needed", event.target.value)}
                  />
                </Field>
                <Field
                  name="hospital"
                  label={en ? "Hospital *" : "হাসপাতাল *"}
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
                  label={en ? "District *" : "জেলা *"}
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
                    <option value="">{en ? "Choose a district" : "জেলা বেছে নিন"}</option>
                    {DISTRICTS.map((district) => (
                      <option key={district} value={district}>
                        {tx(district)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field
                  name="upazila"
                  label={en ? "Upazila *" : "উপজেলা *"}
                  error={errorMessage("upazila")}
                >
                  <select
                    className="input min-h-12"
                    value={form.upazila}
                    onChange={(event) => set("upazila", event.target.value)}
                  >
                    <option value="">{en ? "Choose an upazila" : "উপজেলা বেছে নিন"}</option>
                    {upazilasOf(form.district).map((upazila) => (
                      <option key={upazila} value={upazila}>
                        {tx(upazila)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field
                  name="needed_date"
                  label={en ? "Date blood is needed *" : "যে তারিখে রক্ত লাগবে *"}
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
                  {en ? "Contact details" : "যোগাযোগের তথ্য"}
                </h2>
                <p className="mt-2 text-sm leading-6 text-ink-2">
                  {en
                    ? "Provide a contact so the organization can follow up."
                    : "সংগঠন থেকে যোগাযোগের জন্য একটি নম্বর ও নাম দিন।"}
                </p>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field
                  name="contact_name"
                  label={en ? "Contact person's name *" : "যোগাযোগকারীর নাম *"}
                  error={errorMessage("contact_name")}
                >
                  <input
                    autoComplete="name"
                    className="input min-h-12"
                    value={form.contact_name}
                    onChange={(event) => set("contact_name", event.target.value)}
                  />
                </Field>
                <Field
                  name="contact_phone"
                  label={en ? "Contact mobile *" : "যোগাযোগের মোবাইল নম্বর *"}
                  error={errorMessage("contact_phone")}
                  help={
                    en
                      ? "This number is protected and is not included in the public request feed."
                      : "নম্বরটি সুরক্ষিত থাকে এবং প্রকাশ্য অনুরোধ ফিডে দেখানো হয় না।"
                  }
                >
                  <input
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    className="input min-h-12"
                    value={form.contact_phone}
                    onChange={(event) => set("contact_phone", event.target.value)}
                    placeholder="01XXXXXXXXX"
                  />
                </Field>
                <div className="sm:col-span-2">
                  <Field
                    name="message"
                    label={en ? "Additional note (optional)" : "অতিরিক্ত বিবরণ (ঐচ্ছিক)"}
                    error={errorMessage("message")}
                    help={
                      en
                        ? "This note may be visible publicly. Do not include phone numbers or private medical details."
                        : "এই বিবরণ প্রকাশ্য তালিকায় দেখা যেতে পারে। ফোন নম্বর বা ব্যক্তিগত চিকিৎসা-তথ্য লিখবেন না।"
                    }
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
                  {en ? "Medical details and review" : "চিকিৎসা তথ্য ও পর্যালোচনা"}
                </h2>
                <p className="mt-2 text-sm leading-6 text-ink-2">
                  {en
                    ? "These details can help the team understand the request."
                    : "এই তথ্যগুলো অনুরোধের প্রয়োজন বুঝতে সহায়তা করে।"}
                </p>
              </div>

              <div className="mb-6 rounded-2xl border border-line bg-surface-2 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="break-words font-bold text-ink">
                      {en ? "Public request details" : "প্রকাশ্য অনুরোধের তথ্য"}
                    </h3>
                    <p className="mt-1 break-words text-sm text-ink-2">
                      {form.patient_name} · {form.hospital}
                    </p>
                    <p className="mt-1 text-sm text-ink-3">
                      {tx(form.district)} · {tx(form.upazila)} ·{" "}
                      {form.needed_date ? fmtDateOnly(form.needed_date, locale) : "—"}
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
                    {en ? "Edit request details" : "অনুরোধের তথ্য সম্পাদনা"}
                  </button>
                </div>
              </div>

              <aside className="mb-6 flex items-start gap-3 rounded-2xl border border-brand-100 bg-tint/70 p-4">
                <LockKeyhole
                  className="mt-0.5 h-5 w-5 shrink-0 text-brand-700"
                  aria-hidden="true"
                />
                <p className="text-sm leading-6 text-ink-2">
                  {en
                    ? "Hemoglobin, age, gender, condition, and phone are not part of the public request feed. The optional note from the previous step may be public."
                    : "হিমোগ্লোবিন, বয়স, লিঙ্গ, রোগের তথ্য ও ফোন নম্বর প্রকাশ্য অনুরোধ ফিডে থাকে না। আগের ধাপের ঐচ্ছিক বিবরণ প্রকাশ্য হতে পারে।"}
                </p>
              </aside>

              <div className="grid gap-5 sm:grid-cols-2">
                <Field
                  name="hemoglobin"
                  label={en ? "Hemoglobin (g/dL) *" : "হিমোগ্লোবিন (g/dL) *"}
                  error={errorMessage("hemoglobin")}
                >
                  <input
                    inputMode="decimal"
                    className="input min-h-12"
                    placeholder={en ? "e.g. 7.5" : "যেমন: ৭.৫"}
                    value={form.hemoglobin}
                    onChange={(event) => set("hemoglobin", event.target.value)}
                  />
                </Field>
                <Field
                  name="patient_age"
                  label={en ? "Patient age (optional)" : "রোগীর বয়স (ঐচ্ছিক)"}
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
                  label={en ? "Patient gender (optional)" : "রোগীর লিঙ্গ (ঐচ্ছিক)"}
                  error={errorMessage("patient_gender")}
                >
                  <select
                    className="input min-h-12"
                    value={form.patient_gender}
                    onChange={(event) => set("patient_gender", event.target.value)}
                  >
                    <option value="">{en ? "Prefer not to say" : "উল্লেখ করতে চাই না"}</option>
                    <option value="পুরুষ">{en ? "Male" : "পুরুষ"}</option>
                    <option value="নারী">{en ? "Female" : "নারী"}</option>
                    <option value="অন্যান্য">{en ? "Other" : "অন্যান্য"}</option>
                  </select>
                </Field>
                <Field
                  name="disease"
                  label={en ? "Condition / disease (optional)" : "রোগীর অবস্থা / রোগ (ঐচ্ছিক)"}
                  error={errorMessage("disease")}
                >
                  <input
                    maxLength={500}
                    className="input min-h-12"
                    placeholder={en ? "Only if relevant" : "প্রয়োজন হলে লিখুন"}
                    value={form.disease}
                    onChange={(event) => set("disease", event.target.value)}
                  />
                </Field>
                <Field
                  name="blood_component"
                  label={en ? "Component needed" : "কোন উপাদান প্রয়োজন"}
                  error={errorMessage("blood_component")}
                >
                  <select
                    className="input min-h-12"
                    value={form.blood_component}
                    onChange={(event) => set("blood_component", event.target.value)}
                  >
                    <option value="whole_blood">{en ? "Whole blood" : "সম্পূর্ণ রক্ত"}</option>
                    <option value="platelets">{en ? "Platelets" : "প্লেটলেট"}</option>
                    <option value="plasma">{en ? "Plasma" : "প্লাজমা"}</option>
                  </select>
                </Field>
              </div>
            </section>
          )}

          <div className="mt-8 flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
            <Link href="/" className="btn-ghost min-h-11 justify-center sm:justify-start">
              {en ? "Cancel" : "বাতিল"}
            </Link>
            <div className="flex flex-col-reverse gap-3 sm:flex-row">
              {step > 0 && (
                <button
                  type="button"
                  onClick={() => moveToStep(step - 1)}
                  className="btn-outline min-h-12 w-full sm:w-auto"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  {en ? "Back" : "পেছনে"}
                </button>
              )}
              {step < STEP_FIELDS.length - 1 ? (
                <button
                  type="button"
                  onClick={goNext}
                  className="btn-primary min-h-12 w-full sm:w-auto"
                >
                  {en ? "Continue" : "পরের ধাপ"}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-blood min-h-12 w-full sm:w-auto"
                >
                  <Droplet className="h-4 w-4" aria-hidden="true" />
                  {submitting
                    ? en
                      ? "Posting…"
                      : "পোস্ট হচ্ছে…"
                    : en
                      ? "Publish request"
                      : "অনুরোধ প্রকাশ করুন"}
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
    [help ? helpId : "", error ? errorId : ""].filter(Boolean).join(" ") || undefined;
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
        <p id={errorId} className="mt-1.5 text-xs font-semibold text-blood-700" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
