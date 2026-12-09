"use client";

// রক্তদাতা হওয়ার ফর্মের পাঁচটি কার্ড — নিজের তথ্য, ঠিকানা, লভ্যতা, গোপনীয়তা
// ও সম্মতি। BecomeDonorClient.tsx থেকে আলাদা করা; state ও সাবমিট পেজেই থাকে।
import type { ReactNode } from "react";
import {
  CalendarDays,
  Camera,
  Eye,
  HeartHandshake,
  Info,
  Lock,
  MapPin,
  ShieldCheck,
  Upload,
  UserRound,
} from "lucide-react";
import { BLOOD_GROUPS, DISTRICTS, GENDERS, upazilasOf } from "@/data/constants";
import { getEligibility } from "@/lib/donation";

export type FormState = {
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

type Props = {
  form: FormState;
  set: (key: keyof FormState, value: string | boolean) => void;
  tx: (text: string) => string;
  en: boolean;
  errors: Record<string, string>;
  photo: File | null;
  photoPreview: string | null;
  publicVisible: boolean;
  onPublicVisibleChange: (value: boolean) => void;
  onPhoto: (event: React.ChangeEvent<HTMLInputElement>) => void;
};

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
        <p
          id={`${id}-error`}
          className="mt-1.5 text-sm font-medium text-blood"
          role="alert"
        >
          {error}
        </p>
      )}
    </div>
  );
}

export default function DonorFormFields({
  form,
  set,
  tx,
  en,
  errors,
  photo,
  photoPreview,
  publicVisible,
  onPublicVisibleChange,
  onPhoto,
}: Props) {
  return (
    <>
      <section
        className="border border-line bg-surface shadow-xs rounded-2xl p-4 shadow-sm sm:p-7"
        aria-labelledby="donor-form-heading"
      >
        <div className="mb-5 flex items-start gap-3 border-b border-line pb-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-tint text-on-tint">
            <UserRound className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2
              id="donor-form-heading"
              className="font-display text-lg font-bold text-ink"
            >
              {tx("Your details")}
            </h2>
            <p className="mt-1 text-sm leading-6 text-ink-2">
              {tx(
                "Fields marked with * are required. Your phone is never shown in the public directory.",
              )}
            </p>
          </div>
        </div>

        <div className="mb-6 flex flex-col gap-4 rounded-2xl bg-surface-2 p-4 sm:flex-row sm:items-center">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-surface text-brand ring-1 ring-line">
            {photoPreview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photoPreview}
                alt={tx("Donor profile photo preview")}
                className="h-full w-full object-cover"
              />
            ) : (
              <Camera className="h-7 w-7" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <label htmlFor="donor-photo" className="label">
              {tx("Profile photo (optional)")}
            </label>
            <input
              id="donor-photo"
              type="file"
              accept="image/*"
              onChange={onPhoto}
              className="block min-h-11 w-full cursor-pointer text-sm text-ink-2 file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-xl file:border-0 file:bg-tint file:px-4 file:font-semibold file:text-brand-700 hover:file:bg-brand-100 dark:file:bg-slate-800 dark:file:text-brand-200"
            />
            <p className="mt-1 text-xs leading-5 text-ink-3">
              {tx("Maximum 200 KB; a square crop works best.")}
            </p>
          </div>
        </div>

        <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
          <Field
            id="donor-full-name"
            label={tx("Full name *")}
            error={errors.full_name ? tx("Enter your name.") : undefined}
          >
            <input
              id="donor-full-name"
              autoComplete="name"
              maxLength={120}
              className="input min-h-12"
              value={form.full_name}
              onChange={(event) => set("full_name", event.target.value)}
              aria-invalid={Boolean(errors.full_name)}
              aria-describedby={
                errors.full_name ? "donor-full-name-error" : undefined
              }
            />
          </Field>
          <Field
            id="donor-phone"
            label={tx("Mobile number *")}
            error={
              errors.phone
                ? tx("Enter a valid Bangladesh mobile number.")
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
              aria-describedby={
                errors.phone ? "donor-phone-error" : undefined
              }
            />
          </Field>
          <Field
            id="donor-blood-group"
            label={tx("Blood group *")}
            error={
              errors.blood_group ? tx("Choose a blood group.") : undefined
            }
          >
            <select
              id="donor-blood-group"
              className="input min-h-12"
              value={form.blood_group}
              onChange={(event) => set("blood_group", event.target.value)}
              aria-invalid={Boolean(errors.blood_group)}
              aria-describedby={
                errors.blood_group ? "donor-blood-group-error" : undefined
              }
            >
              <option value="">{tx("Select a group")}</option>
              {BLOOD_GROUPS.map((bloodGroup) => (
                <option key={bloodGroup} value={bloodGroup}>
                  {bloodGroup}
                </option>
              ))}
            </select>
          </Field>
          <Field
            id="donor-age"
            label={tx("Age (18–60, optional)")}
            error={
              errors.age ? tx("Age must be between 18 and 60.") : undefined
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
          <Field id="donor-gender" label={tx("Gender (optional)")}>
            <select
              id="donor-gender"
              className="input min-h-12"
              value={form.gender}
              onChange={(event) => set("gender", event.target.value)}
            >
              <option value="">{tx("Prefer not to say")}</option>
              {GENDERS.map((gender) => (
                <option key={gender} value={gender}>
                  {tx(gender)}
                </option>
              ))}
            </select>
          </Field>
          <Field
            id="donor-area"
            label={tx("Area or neighborhood (optional)")}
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
        className="border border-line bg-surface shadow-xs rounded-2xl p-4 shadow-sm sm:p-7"
        aria-labelledby="donor-location-heading"
      >
        <div className="mb-5 flex items-start gap-3 border-b border-line pb-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-tint text-on-tint">
            <MapPin className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2
              id="donor-location-heading"
              className="font-display text-lg font-bold text-ink"
            >
              {tx("Where can you donate?")}
            </h2>
            <p className="mt-1 text-sm leading-6 text-ink-2">
              {tx(
                "Choose the district and upazila where donors can reach you.",
              )}
            </p>
          </div>
        </div>

        <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
          <Field
            id="donor-district"
            label={tx("District *")}
            error={errors.district ? tx("Choose a district.") : undefined}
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
              aria-describedby={
                errors.district ? "donor-district-error" : undefined
              }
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
            label={tx("Upazila *")}
            error={errors.upazila ? tx("Choose an upazila.") : undefined}
          >
            <select
              id="donor-upazila"
              autoComplete="address-level2"
              className="input min-h-12"
              value={form.upazila}
              onChange={(event) => set("upazila", event.target.value)}
              aria-invalid={Boolean(errors.upazila)}
              aria-describedby={
                errors.upazila ? "donor-upazila-error" : undefined
              }
            >
              <option value="">{tx("Select an upazila")}</option>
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
        className="border border-line bg-surface shadow-xs rounded-2xl p-4 shadow-sm sm:p-7"
        aria-labelledby="donor-availability-heading"
      >
        <div className="mb-5 flex items-start gap-3 border-b border-line pb-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blood-50 dark:bg-blood-950 text-blood dark:text-blood-300">
            <HeartHandshake className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2
              id="donor-availability-heading"
              className="font-display text-lg font-bold text-ink"
            >
              {tx("Donation availability")}
            </h2>
            <p className="mt-1 text-sm leading-6 text-ink-2">
              {tx(
                "An optional last donation date helps estimate when you may be eligible again.",
              )}
            </p>
          </div>
        </div>

        <Field
          id="donor-last-donation-date"
          label={tx("Last donation date (optional)")}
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
                  className={`mt-2 text-sm font-medium ${eligibility.eligible ? "text-success " : "text-amber-700 dark:text-amber-300"}`}
                >
                  {eligibility.eligible
                    ? tx("✓ You may be eligible to donate now.")
                    : en
                      ? `${eligibility.daysRemaining} days remaining (eligible ${eligibility.nextEligibleText}).`
                      : `আর ${eligibility.daysRemaining.toLocaleString("bn-BD")} দিন বাকি (${eligibility.nextEligibleText})।`}
                </p>
              );
            })()}
        </Field>

        <label
          htmlFor="donor-available"
          className="mt-5 flex min-h-14 cursor-pointer items-start gap-3 rounded-2xl border border-success-200 bg-success-50 p-4 text-success-900 dark:border-success-900/50 dark:bg-success-950 dark:text-success-200"
        >
          <input
            id="donor-available"
            type="checkbox"
            checked={form.is_available}
            onChange={(event) => set("is_available", event.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 rounded border-line-strong text-success focus:ring-success-500"
          />
          <span className="text-sm font-semibold leading-6">
            {tx("I am currently available to donate blood.")}
          </span>
        </label>

        <div className="mt-5">
          <Field
            id="donor-notes"
            label={tx("Additional information (optional)")}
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
        className="border border-line bg-surface shadow-xs rounded-2xl p-4 shadow-sm sm:p-7"
        aria-labelledby="donor-privacy-heading"
      >
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-success-50 text-success ring-1 ring-success-200 dark:bg-success-950 dark:text-success-300 dark:ring-success-900/50">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h2
              id="donor-privacy-heading"
              className="font-display text-lg font-bold text-ink"
            >
              {tx("Your privacy, your choice")}
            </h2>
            <p className="mt-1 text-sm leading-6 text-ink-2">
              {tx(
                "Your donor record is private by default. Your phone number is never displayed in the public list; authorized people may reveal it only through the protected contact flow.",
              )}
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
            onChange={(event) => onPublicVisibleChange(event.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 rounded border-line-strong text-brand focus:ring-brand-500"
          />
          <span className="text-sm leading-6 text-ink">
            {tx(
              "I agree to show only my name, blood group, district, and upazila in the public donor directory.",
            )}
          </span>
        </label>
        <p className="mt-3 rounded-xl bg-surface-2 px-4 py-3 text-xs leading-5 text-ink-3">
          {tx(
            "You can update this listing preference later from your profile.",
          )}
        </p>
      </section>
    </>
  );
}
