"use client";

import {
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  HeartHandshake,
  MapPin,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { BLOOD_GROUPS, DISTRICTS, upazilasOf, GENDERS } from "@/data/constants";
import { getEligibility } from "@/lib/donation";
import { scrollToPageTop } from "@/lib/motion";
import { useLang, useTr } from "@/lib/useLang";
import { donorSchema, zodErrors } from "@/lib/validation";
import { normalizeBdPhone } from "@/lib/phone";

type FormState = {
  full_name: string;
  phone: string;
  blood_group: string;
  gender: string;
  age: string;
  district: string;
  upazila: string;
  area: string;
  last_donation_date: string;
  is_available: boolean;
  notes: string;
};

export default function BecomeDonorPage() {
  const { t: tx } = useTr();
  const supabase = useMemo(() => createClient(), []);
  const lang = useLang();
  const en = lang === "en";
  const [form, setForm] = useState<FormState>({
    full_name: "",
    phone: "",
    blood_group: "",
    gender: "",
    age: "",
    // Store the canonical value regardless of the display language.
    district: "সুনামগঞ্জ",
    upazila: "",
    area: "",
    last_donation_date: "",
    is_available: true,
    notes: "",
  });
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [publicVisible, setPublicVisible] = useState(false);
  const [done, setDone] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void supabase.auth
      .getUser()
      .then(({ data }) => {
        if (active) setUserId(data.user?.id ?? null);
      })
      .catch(() => {
        if (active) setUserId(null);
      });
    return () => {
      active = false;
    };
  }, [supabase]);

  useEffect(() => {
    if (!photo) {
      setPhotoPreview(null);
      return;
    }
    const previewUrl = URL.createObjectURL(photo);
    setPhotoPreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [photo]);

  useEffect(() => {
    const firstInvalid = document.querySelector<HTMLElement>('[aria-invalid="true"]');
    firstInvalid?.focus();
  }, [errors]);

  const set = (key: keyof FormState, value: string | boolean) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const onPhoto = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0] ?? null;
    if (selected && selected.size > 200 * 1024) {
      setServerError(
        en
          ? "Image must be under 200KB. Please compress it and try again."
          : "ছবি ২০০ কিলোবাইটের মধ্যে হতে হবে। ছবি ছোট করে আবার চেষ্টা করুন।",
      );
      setPhoto(null);
      event.target.value = "";
      return;
    }
    setServerError(null);
    setPhoto(selected);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setServerError(null);
    setErrors({});
    const parsed = donorSchema.safeParse(form);
    if (!parsed.success) {
      setErrors(zodErrors(parsed.error));
      return;
    }

    setSubmitting(true);
    try {
      let photo_url: string | null = null;
      if (photo) {
        const formData = new FormData();
        formData.append("file", photo);
        const response = await fetch("/api/upload", { method: "POST", body: formData });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error);
        photo_url = json.url;
      }

      const { error } = await supabase.from("donors").insert({
        ...(userId ? { user_id: userId } : {}),
        full_name: parsed.data.full_name,
        phone: normalizeBdPhone(parsed.data.phone),
        blood_group: parsed.data.blood_group,
        gender: parsed.data.gender || null,
        age: parsed.data.age ?? null,
        district: parsed.data.district,
        upazila: parsed.data.upazila,
        area: parsed.data.area || null,
        photo_url,
        last_donation_date: parsed.data.last_donation_date || null,
        is_available: parsed.data.is_available,
        notes: parsed.data.notes || null,
        public_visible: publicVisible,
      });
      if (error) throw new Error("error");
      setDone(true);
      scrollToPageTop();
    } catch (submitError: unknown) {
      setServerError(submitError instanceof Error ? submitError.message : "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="container-page py-10 sm:py-16">
        <section
          className="border border-line bg-surface shadow-xs mx-auto max-w-xl rounded-3xl p-6 text-center shadow-sm sm:p-10"
          aria-live="polite"
        >
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 /30">
            <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
          </span>
          <p className="eyebrow mx-auto mt-5">{en ? "Registration received" : "নিবন্ধন সম্পন্ন"}</p>
          <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            {en ? "Thank you for stepping forward" : "মানবিক উদ্যোগে এগিয়ে আসার জন্য ধন্যবাদ"}
          </h1>
          <p className="mt-3 leading-7 text-ink-2">
            {en
              ? publicVisible
                ? "Your donor listing preference has been saved. Your phone number remains private."
                : "Your record is saved privately. You can opt into the public donor directory later."
              : publicVisible
                ? "আপনার তথ্য ও প্রকাশ্য তালিকায় দেখানোর সম্মতি সংরক্ষিত হয়েছে। ফোন নম্বর ব্যক্তিগতই থাকবে।"
                : "আপনার তথ্য ব্যক্তিগতভাবে সংরক্ষিত হয়েছে; চাইলে পরে পাবলিক তালিকায় দেখানোর সম্মতি দিতে পারবেন।"}
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link href="/donors" className="btn-primary min-h-12">
              {en ? "View donor directory" : "রক্তদাতা তালিকা দেখুন"}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/" className="btn-outline min-h-12">
              {en ? "Back home" : "হোমে ফিরুন"}
            </Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="container-page py-7 sm:py-12">
      <div className="mx-auto max-w-4xl">
        <header className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-900 via-brand-700 to-brand-600 p-5 text-white shadow-card sm:p-8">
          <span
            className="pointer-events-none absolute -right-10 -top-16 h-52 w-52 rounded-full bg-surface blur-3xl"
            aria-hidden="true"
          />
          <div className="relative flex items-start gap-4 sm:gap-5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-surface text-white ring-1 ring-white/20 sm:h-14 sm:w-14">
              <HeartHandshake className="h-6 w-6 sm:h-7 sm:w-7" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <span className="inline-flex rounded-full bg-surface px-3 py-1 text-xs font-bold tracking-wide text-white/90">
                {en ? "Humanitarian initiative" : "মানবিক উদ্যোগ"}
              </span>
              <h1 className="mt-3 font-display text-2xl font-extrabold leading-tight tracking-tight sm:text-4xl">
                {en ? "Register as a blood donor" : "রক্তদাতা হিসেবে নিবন্ধন করুন"}
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-white/80 sm:text-base sm:leading-7">
                {en
                  ? "Join the Sylhet blood donation network. Every registration can help save a life."
                  : "সিলেট বিভাগের রক্তদান নেটওয়ার্কে যুক্ত হোন। আপনার নিবন্ধন কারও জীবন বাঁচাতে সাহায্য করতে পারে।"}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-surface px-3 text-xs font-semibold text-white">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {en ? "Private by default" : "ডিফল্টভাবে ব্যক্তিগত"}
                </span>
                <span className="inline-flex min-h-8 items-center rounded-full bg-surface px-3 text-xs font-semibold text-white">
                  {en ? "You control public listing" : "প্রকাশ্য তালিকার সিদ্ধান্ত আপনার"}
                </span>
              </div>
            </div>
          </div>
        </header>

        <form
          onSubmit={submit}
          noValidate
          aria-labelledby="donor-form-heading"
          aria-busy={submitting}
          className="mt-5 space-y-5 sm:mt-7"
        >
          {serverError && (
            <div
              className="flex items-start gap-3 rounded-2xl border border-blood-200 bg-blood-50 p-4 text-sm font-medium text-blood-700 dark:border-blood-900/60"
              role="alert"
            >
              <AlertIcon />
              <p>{serverError}</p>
            </div>
          )}

          <section
            className="border border-line bg-surface shadow-xs rounded-3xl p-4 shadow-sm sm:p-7"
            aria-labelledby="donor-form-heading"
          >
            <div className="mb-5 flex items-start gap-3 border-b border-line pb-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-tint text-brand-700">
                <UserRound className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 id="donor-form-heading" className="font-display text-lg font-bold text-ink">
                  {en ? "Your details" : "আপনার তথ্য"}
                </h2>
                <p className="mt-1 text-sm leading-6 text-ink-2">
                  {en
                    ? "Fields marked with * are required. Your phone is never shown in the public directory."
                    : "* চিহ্নিত তথ্যগুলো আবশ্যক। আপনার ফোন নম্বর কখনো প্রকাশ্য তালিকায় দেখানো হয় না।"}
                </p>
              </div>
            </div>

            <div className="mb-6 flex flex-col gap-4 rounded-2xl bg-surface-2 p-4 sm:flex-row sm:items-center">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-surface text-brand-600 ring-1 ring-line">
                {photoPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={photoPreview}
                    alt={en ? "Donor profile photo preview" : "রক্তদাতার প্রোফাইল ছবির প্রিভিউ"}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Camera className="h-7 w-7" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <label htmlFor="donor-photo" className="label">
                  {en ? "Profile photo (optional)" : "প্রোফাইল ছবি (ঐচ্ছিক)"}
                </label>
                <input
                  id="donor-photo"
                  type="file"
                  accept="image/*"
                  onChange={onPhoto}
                  className="block min-h-11 w-full cursor-pointer text-sm text-ink-2 file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-xl file:border-0 file:bg-tint file:px-4 file:font-semibold file:text-brand-700 hover:file:bg-brand-100 dark:file:bg-slate-800 dark:file:text-brand-200"
                />
                <p className="mt-1 text-xs leading-5 text-ink-3">
                  {en
                    ? "Maximum 200 KB; a square crop works best."
                    : "সর্বোচ্চ ২০০ কিলোবাইট; চৌকো ছবি ভালো দেখাবে।"}
                </p>
              </div>
            </div>

            <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
              <Field
                id="donor-full-name"
                label={en ? "Full name *" : "পুরো নাম *"}
                error={
                  errors.full_name ? (en ? "Enter your name." : "আপনার নাম লিখুন।") : undefined
                }
              >
                <input
                  id="donor-full-name"
                  autoComplete="name"
                  maxLength={120}
                  className="input min-h-12"
                  value={form.full_name}
                  onChange={(event) => set("full_name", event.target.value)}
                  aria-invalid={Boolean(errors.full_name)}
                  aria-describedby={errors.full_name ? "donor-full-name-error" : undefined}
                />
              </Field>
              <Field
                id="donor-phone"
                label={en ? "Mobile number *" : "মোবাইল নম্বর *"}
                error={
                  errors.phone
                    ? en
                      ? "Enter a valid Bangladesh mobile number."
                      : "সঠিক বাংলাদেশি মোবাইল নম্বর লিখুন।"
                    : undefined
                }
              >
                <input
                  id="donor-phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  maxLength={20}
                  className="input min-h-12"
                  value={form.phone}
                  onChange={(event) => set("phone", event.target.value)}
                  placeholder="01XXXXXXXXX"
                  aria-invalid={Boolean(errors.phone)}
                  aria-describedby={errors.phone ? "donor-phone-error" : undefined}
                />
              </Field>
              <Field
                id="donor-blood-group"
                label={en ? "Blood group *" : "রক্তের গ্রুপ *"}
                error={
                  errors.blood_group
                    ? en
                      ? "Choose a blood group."
                      : "রক্তের গ্রুপ নির্বাচন করুন।"
                    : undefined
                }
              >
                <select
                  id="donor-blood-group"
                  className="input min-h-12"
                  value={form.blood_group}
                  onChange={(event) => set("blood_group", event.target.value)}
                  aria-invalid={Boolean(errors.blood_group)}
                  aria-describedby={errors.blood_group ? "donor-blood-group-error" : undefined}
                >
                  <option value="">{en ? "Select a group" : "রক্তের গ্রুপ নির্বাচন করুন"}</option>
                  {BLOOD_GROUPS.map((bloodGroup) => (
                    <option key={bloodGroup} value={bloodGroup}>
                      {bloodGroup}
                    </option>
                  ))}
                </select>
              </Field>
              <Field
                id="donor-age"
                label={en ? "Age (18–60, optional)" : "বয়স (১৮–৬০, ঐচ্ছিক)"}
                error={
                  errors.age
                    ? en
                      ? "Age must be between 18 and 60."
                      : "বয়স ১৮ থেকে ৬০-এর মধ্যে হতে হবে।"
                    : undefined
                }
              >
                <input
                  id="donor-age"
                  type="number"
                  min={18}
                  max={60}
                  inputMode="numeric"
                  className="input min-h-12"
                  value={form.age}
                  onChange={(event) => set("age", event.target.value)}
                  aria-invalid={Boolean(errors.age)}
                  aria-describedby={errors.age ? "donor-age-error" : undefined}
                />
              </Field>
              <Field id="donor-gender" label={en ? "Gender (optional)" : "লিঙ্গ (ঐচ্ছিক)"}>
                <select
                  id="donor-gender"
                  className="input min-h-12"
                  value={form.gender}
                  onChange={(event) => set("gender", event.target.value)}
                >
                  <option value="">{en ? "Prefer not to say" : "উল্লেখ করতে চাই না"}</option>
                  {GENDERS.map((gender) => (
                    <option key={gender} value={gender}>
                      {tx(gender)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field
                id="donor-area"
                label={en ? "Area or neighborhood (optional)" : "এলাকা বা মহল্লা (ঐচ্ছিক)"}
              >
                <input
                  id="donor-area"
                  maxLength={200}
                  autoComplete="address-line2"
                  className="input min-h-12"
                  value={form.area}
                  onChange={(event) => set("area", event.target.value)}
                />
              </Field>
            </div>
          </section>

          <section
            className="border border-line bg-surface shadow-xs rounded-3xl p-4 shadow-sm sm:p-7"
            aria-labelledby="donor-location-heading"
          >
            <div className="mb-5 flex items-start gap-3 border-b border-line pb-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-tint text-brand-700">
                <MapPin className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 id="donor-location-heading" className="font-display text-lg font-bold text-ink">
                  {en ? "Where can you donate?" : "কোথায় রক্ত দিতে পারবেন?"}
                </h2>
                <p className="mt-1 text-sm leading-6 text-ink-2">
                  {en
                    ? "Choose the district and upazila where donors can reach you."
                    : "যে জেলা ও উপজেলায় আপনার সঙ্গে যোগাযোগ করা যাবে তা বেছে নিন।"}
                </p>
              </div>
            </div>

            <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
              <Field
                id="donor-district"
                label={en ? "District *" : "জেলা *"}
                error={
                  errors.district ? (en ? "Choose a district." : "জেলা নির্বাচন করুন।") : undefined
                }
              >
                <select
                  id="donor-district"
                  autoComplete="address-level1"
                  className="input min-h-12"
                  value={form.district}
                  onChange={(event) => {
                    set("district", event.target.value);
                    set("upazila", "");
                  }}
                  aria-invalid={Boolean(errors.district)}
                  aria-describedby={errors.district ? "donor-district-error" : undefined}
                >
                  {DISTRICTS.map((district) => (
                    <option key={district} value={district}>
                      {tx(district)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field
                id="donor-upazila"
                label={en ? "Upazila *" : "উপজেলা *"}
                error={
                  errors.upazila ? (en ? "Choose an upazila." : "উপজেলা নির্বাচন করুন।") : undefined
                }
              >
                <select
                  id="donor-upazila"
                  autoComplete="address-level2"
                  className="input min-h-12"
                  value={form.upazila}
                  onChange={(event) => set("upazila", event.target.value)}
                  aria-invalid={Boolean(errors.upazila)}
                  aria-describedby={errors.upazila ? "donor-upazila-error" : undefined}
                >
                  <option value="">{en ? "Select an upazila" : "উপজেলা নির্বাচন করুন"}</option>
                  {upazilasOf(form.district).map((upazila) => (
                    <option key={upazila} value={upazila}>
                      {tx(upazila)}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          </section>

          <section
            className="border border-line bg-surface shadow-xs rounded-3xl p-4 shadow-sm sm:p-7"
            aria-labelledby="donor-availability-heading"
          >
            <div className="mb-5 flex items-start gap-3 border-b border-line pb-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blood-50 text-blood-700">
                <HeartHandshake className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2
                  id="donor-availability-heading"
                  className="font-display text-lg font-bold text-ink"
                >
                  {en ? "Donation availability" : "রক্তদানের প্রস্তুতি"}
                </h2>
                <p className="mt-1 text-sm leading-6 text-ink-2">
                  {en
                    ? "An optional last donation date helps estimate when you may be eligible again."
                    : "সর্বশেষ রক্তদানের তারিখ দিলে পরবর্তীবার কবে দিতে পারবেন তা বোঝা সহজ হবে।"}
                </p>
              </div>
            </div>

            <Field
              id="donor-last-donation-date"
              label={en ? "Last donation date (optional)" : "সর্বশেষ রক্তদানের তারিখ (ঐচ্ছিক)"}
            >
              <input
                id="donor-last-donation-date"
                type="date"
                className="input min-h-12"
                value={form.last_donation_date}
                onChange={(event) => {
                  const date = event.target.value;
                  set("last_donation_date", date);
                  const eligibility = getEligibility(date || null);
                  set("is_available", eligibility.eligible);
                }}
              />
              {form.last_donation_date &&
                (() => {
                  const eligibility = getEligibility(form.last_donation_date);
                  return (
                    <p
                      className={`mt-2 text-sm font-medium ${eligibility.eligible ? "text-emerald-700 " : "text-amber-700 dark:text-amber-300"}`}
                    >
                      {eligibility.eligible
                        ? en
                          ? "✓ You may be eligible to donate now."
                          : "✓ আপনি এখন রক্তদানে প্রস্তুত হতে পারেন।"
                        : en
                          ? `${eligibility.daysRemaining} days remaining (eligible ${eligibility.nextEligibleText}).`
                          : `আর ${eligibility.daysRemaining.toLocaleString("bn-BD")} দিন বাকি (${eligibility.nextEligibleText})।`}
                    </p>
                  );
                })()}
            </Field>

            <label
              htmlFor="donor-available"
              className="mt-5 flex min-h-14 cursor-pointer items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900 dark:border-emerald-900/50 /20"
            >
              <input
                id="donor-available"
                type="checkbox"
                checked={form.is_available}
                onChange={(event) => set("is_available", event.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 rounded border-line-strong text-emerald-600 focus:ring-emerald-500"
              />
              <span className="text-sm font-semibold leading-6">
                {en
                  ? "I am currently available to donate blood."
                  : "আমি বর্তমানে রক্তদানে প্রস্তুত আছি।"}
              </span>
            </label>

            <div className="mt-5">
              <Field
                id="donor-notes"
                label={en ? "Additional information (optional)" : "অতিরিক্ত তথ্য (ঐচ্ছিক)"}
              >
                <textarea
                  id="donor-notes"
                  maxLength={1000}
                  rows={4}
                  className="input min-h-28 resize-y"
                  value={form.notes}
                  onChange={(event) => set("notes", event.target.value)}
                />
              </Field>
            </div>
          </section>

          <section
            className="border border-line bg-surface shadow-xs rounded-3xl p-4 shadow-sm sm:p-7"
            aria-labelledby="donor-privacy-heading"
          >
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 /30">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 id="donor-privacy-heading" className="font-display text-lg font-bold text-ink">
                  {en ? "Your privacy, your choice" : "আপনার গোপনীয়তা, আপনার সিদ্ধান্ত"}
                </h2>
                <p className="mt-1 text-sm leading-6 text-ink-2">
                  {en
                    ? "Your donor record is private by default. Your phone number is never displayed in the public list; authorized people may reveal it only through the protected contact flow."
                    : "ডিফল্টভাবে আপনার দাতা-তথ্য ব্যক্তিগত থাকে। ফোন নম্বর প্রকাশ্য তালিকায় দেখানো হয় না—অনুমোদিত ব্যক্তিরা সুরক্ষিত যোগাযোগ-প্রক্রিয়ায় এটি দেখতে পারেন।"}
                </p>
              </div>
            </div>
            <label
              htmlFor="donor-public-visible"
              className="mt-5 flex min-h-16 cursor-pointer items-start gap-3 rounded-2xl border border-line p-4 transition hover:border-brand-300 dark:hover:border-brand-700"
            >
              <input
                id="donor-public-visible"
                type="checkbox"
                checked={publicVisible}
                onChange={(event) => setPublicVisible(event.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 rounded border-line-strong text-brand-600 focus:ring-brand-500"
              />
              <span className="text-sm leading-6 text-ink">
                {en
                  ? "I agree to show only my name, blood group, district, and upazila in the public donor directory."
                  : "আমি সম্মতি দিচ্ছি—প্রকাশ্য দাতা তালিকায় শুধু আমার নাম, রক্তের গ্রুপ, জেলা ও উপজেলা দেখানো যাবে।"}
              </span>
            </label>
            <p className="mt-3 rounded-xl bg-surface-2 px-4 py-3 text-xs leading-5 text-ink-3">
              {en
                ? "You can update this listing preference later from your profile."
                : "পরে নিজের প্রোফাইল থেকেও তালিকায় দেখানোর সিদ্ধান্ত বদলাতে পারবেন।"}
            </p>
          </section>

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Link href="/" className="btn-outline min-h-12">
              {en ? "Cancel" : "বাতিল"}
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary min-h-12 disabled:cursor-wait"
              aria-live="polite"
            >
              {submitting
                ? en
                  ? "Registering…"
                  : "নিবন্ধন হচ্ছে…"
                : en
                  ? "Complete registration"
                  : "নিবন্ধন সম্পন্ন করুন"}
              {!submitting && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({
  label,
  id,
  error,
  children,
}: {
  label: string;
  id: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="label">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-blood-700" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function AlertIcon() {
  return (
    <svg
      className="mt-0.5 h-5 w-5 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 8v4m0 4h.01M10.3 3.86 2.8 17a2 2 0 0 0 1.74 3h14.92a2 2 0 0 0 1.74-3l-7.46-13.14a2 2 0 0 0-3.48 0Z"
      />
    </svg>
  );
}
