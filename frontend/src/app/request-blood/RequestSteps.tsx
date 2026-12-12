"use client";

// রক্তের অনুরোধের তিনটি ধাপের ফর্ম — রোগীর তথ্য, যোগাযোগ, চিকিৎসার বিবরণ ও
// পুনরালোচনা। RequestBloodClient.tsx থেকে আলাদা করা (সেখানে state, ভ্যালিডেশন
// ও সাবমিট থাকে)। টেক্সট হুবহু অপরিবর্তিত।
import { isValidElement, cloneElement } from "react";
import type { ReactNode, ReactElement } from "react";
import {
  AlertTriangle,
  LockKeyhole,
  CheckCircle2,
  Droplet,
  FileText,
  HeartPulse,
  Hospital,
  Info,
  Phone,
  Upload,
  User,
} from "lucide-react";
import { BLOOD_GROUPS, DISTRICTS, upazilasOf } from "@/data/constants";
import { todayDateOnly, fmtDateOnly } from "@/lib/date";
import BloodGroupBadge from "@/components/BloodGroupBadge";

type Tx = (key: string) => string;

export type RequestStepProps = {
  step: number;
  form: Record<string, any>;
  set: (key: string, value: unknown) => void;
  tx: Tx;
  errorMessage: (field: string) => string | undefined;
  en: boolean;
  locale: string;
};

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

export function StepPatient({ step, form, set, tx, errorMessage }: RequestStepProps) {
  if (step !== 0) return null;
  return (
      <section aria-labelledby="request-step-1-title">
        <div className="mb-6">
          <h2
            id="request-step-1-title"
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
  );
}

export function StepContact({ step, form, set, tx, errorMessage }: RequestStepProps) {
  if (step !== 1) return null;
  return (
      <section aria-labelledby="request-step-2-title">
        <div className="mb-6">
          <h2
            id="request-step-2-title"
            tabIndex={-1}
            className="font-display text-xl font-bold text-ink focus:outline-none sm:text-2xl"
          >
            {tx("Contact details")}
          </h2>
          <p className="mt-2 text-sm leading-6 text-ink-2">
            {tx("This step collects contact details. Production display and contact-access behavior have not been independently verified; provide only the minimum information needed.")}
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
              "A contact number is required for this form. Production display and contact-access behavior have not been independently verified; do not add sensitive details.",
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
  );
}

export function StepMedical({
  step,
  form,
  set,
  tx,
  en,
  locale,
  errorMessage,
  onEditDetails,
}: RequestStepProps & { onEditDetails: () => void }) {
  if (step !== 2) return null;
  return (
      <section aria-labelledby="request-step-3-title">
        <div className="mb-6">
          <h2
            id="request-step-3-title"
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
              onClick={onEditDetails}
              className="focus-ring inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-brand hover:bg-tint"
            >
              {tx("Edit request details")}
            </button>
          </div>
        </div>

        <aside className="mb-6 flex items-start gap-3 rounded-2xl border border-brand-100 bg-tint/70 p-4">
          <LockKeyhole
            className="mt-0.5 h-5 w-5 shrink-0 text-brand"
            aria-hidden="true"
          />
          <p className="text-sm leading-6 text-ink-2">
            {tx(
              "The form collects health and contact details. Production request queries and privacy filters have not been independently verified; some request details or notes may be public. Submit only necessary information and avoid sensitive details, especially in the optional note.",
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
  );
}
