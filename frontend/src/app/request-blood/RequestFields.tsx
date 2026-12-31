"use client";

// রক্তের অনুরোধের সব ঘর এক পাতায়। RequestBloodClient.tsx-এ state, ভ্যালিডেশন ও
// সাবমিট থাকে। আবশ্যক ঘর আগে, ঐচ্ছিকগুলো নিচের ভাঁজ করা অংশে।
import { isValidElement, cloneElement } from "react";
import type { ReactNode, ReactElement } from "react";
import { ChevronDown, Minus, Plus } from "lucide-react";
import { BLOOD_GROUPS, DISTRICTS, upazilasOf } from "@/data/constants";
import { addDaysToDateOnly, todayDateOnly } from "@/lib/date";
import { sunamganjFacilities, sylhetFacilities } from "@/data/emergency";

const HOSPITAL_OPTIONS = [
  ...sunamganjFacilities.map((facility) => ({
    name: facility.name,
    district: "সুনামগঞ্জ",
    upazila: facility.area,
  })),
  ...sylhetFacilities.map((facility) => ({
    name: facility.name,
    district: "সিলেট",
    upazila: facility.area,
  })),
];

export type RequestFieldsProps = {
  form: Record<string, any>;
  set: (key: string, value: unknown) => void;
  tx: (key: string) => string;
  errorMessage: (field: string) => string | undefined;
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

export function RequiredFields({ form, set, tx, errorMessage }: RequestFieldsProps) {
  const today = todayDateOnly();
  const dateChips = [
    { label: tx("আজ"), value: today },
    { label: tx("কাল"), value: addDaysToDateOnly(today, 1) },
    { label: tx("পরশু"), value: addDaysToDateOnly(today, 2) },
  ];
  const units = Number(form.units_needed) || 1;
  const setUnits = (next: number) =>
    set("units_needed", String(Math.min(10, Math.max(1, next))));

  return (
    <>
      <section aria-labelledby="request-patient-title">
        <h2 id="request-patient-title" className="flex items-center gap-2.5 font-display text-xl font-bold text-ink">
          <span
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-tint font-display text-sm font-extrabold text-brand"
          >
            1
          </span>
          {tx("Patient and hospital:")}
        </h2>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          <Field
            name="patient_name"
            label={tx("Patient name *")}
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
            name="hospital"
            label={tx("Hospital *")}
            error={errorMessage("hospital")}
            help={tx("Type the first letters — hospitals we know appear as suggestions.")}
          >
            <input
              autoComplete="organization"
              list="request-hospital-list"
              className="input min-h-12"
              value={form.hospital}
              onChange={(event) => {
                const value = event.target.value;
                set("hospital", value);
                const match = HOSPITAL_OPTIONS.find((option) => option.name === value);
                if (match) {
                  set("district", match.district);
                  const options = upazilasOf(match.district) as readonly string[];
                  set(
                    "upazila",
                    options.includes(match.upazila) ? match.upazila : "",
                  );
                }
              }}
            />
          </Field>
          <datalist id="request-hospital-list">
            {HOSPITAL_OPTIONS.map((option) => (
              <option key={option.name} value={option.name} />
            ))}
          </datalist>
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
        </div>
      </section>

      <section aria-labelledby="request-blood-title" className="mt-8 border-t border-line pt-6">
        <h2 id="request-blood-title" className="flex items-center gap-2.5 font-display text-xl font-bold text-ink">
          <span
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-tint font-display text-sm font-extrabold text-brand"
          >
            2
          </span>
          {tx("Blood and date")}
        </h2>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          <div id="field-blood_group" className="sm:col-span-2">
            <span id="request-blood_group-label" className="label">
              {tx("Blood group *")}
            </span>
            <div
              role="group"
              aria-labelledby="request-blood_group-label"
              aria-describedby={
                errorMessage("blood_group") ? "request-blood_group-error" : undefined
              }
              className="grid grid-cols-4 gap-2"
            >
              {BLOOD_GROUPS.map((bloodGroup) => {
                const active = form.blood_group === bloodGroup;
                return (
                  <button
                    key={bloodGroup}
                    type="button"
                    aria-pressed={active}
                    onClick={() => set("blood_group", bloodGroup)}
                    className={`min-h-12 rounded-xl border text-base font-extrabold transition-colors ${
                      active
                        ? "border-blood-600 bg-blood-600 text-white"
                        : "border-line bg-surface text-ink hover:border-line-strong hover:bg-surface-2"
                    }`}
                  >
                    {bloodGroup}
                  </button>
                );
              })}
            </div>
            {/* ছোট স্ক্রিনেও চেনা যায়; পর্দায় দেখা যায় না, কীবোর্ড-ফোকাসও নয়। */}
            <select
              id="request-blood_group"
              name="blood_group"
              aria-label={tx("Blood group *")}
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
              aria-invalid={Boolean(errorMessage("blood_group"))}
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
            {errorMessage("blood_group") && (
              <p
                id="request-blood_group-error"
                className="mt-1.5 text-xs font-semibold text-blood"
                role="alert"
              >
                {errorMessage("blood_group")}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="request-units_needed" className="label">
              {tx("Units needed *")}
            </label>
            <div className="flex items-stretch gap-2">
              <button
                type="button"
                onClick={() => setUnits(units - 1)}
                disabled={units <= 1}
                aria-label={tx("কমান")}
                className="btn-outline min-h-12 w-12 shrink-0 px-0 disabled:opacity-50"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <input
                id="request-units_needed"
                name="units_needed"
                type="number"
                min={1}
                max={10}
                inputMode="numeric"
                aria-invalid={Boolean(errorMessage("units_needed"))}
                aria-describedby={
                  errorMessage("units_needed") ? "request-units_needed-error" : undefined
                }
                className="input min-h-12 text-center"
                value={form.units_needed}
                onChange={(event) => set("units_needed", event.target.value)}
              />
              <button
                type="button"
                onClick={() => setUnits(units + 1)}
                disabled={units >= 10}
                aria-label={tx("বাড়ান")}
                className="btn-outline min-h-12 w-12 shrink-0 px-0 disabled:opacity-50"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            {errorMessage("units_needed") && (
              <p
                id="request-units_needed-error"
                className="mt-1.5 text-xs font-semibold text-blood"
                role="alert"
              >
                {errorMessage("units_needed")}
              </p>
            )}
          </div>

          <div>
            <span id="request-needed_date-label" className="label">
              {tx("Date blood is needed *")}
            </span>
            <div className="flex flex-wrap gap-2">
              {dateChips.map((chip) => {
                const active = form.needed_date === chip.value;
                return (
                  <button
                    key={chip.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => set("needed_date", chip.value)}
                    className={`min-h-11 rounded-xl border px-3 text-sm font-semibold ${
                      active
                        ? "border-brand-600 bg-tint text-brand"
                        : "border-line bg-surface text-ink-2 hover:bg-surface-2"
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
            <input
              id="request-needed_date"
              name="needed_date"
              type="date"
              min={today}
              aria-label={tx("Date blood is needed *")}
              aria-invalid={Boolean(errorMessage("needed_date"))}
              aria-describedby={
                errorMessage("needed_date") ? "request-needed_date-error" : undefined
              }
              className="input mt-2 min-h-12"
              value={form.needed_date}
              onChange={(event) => set("needed_date", event.target.value)}
            />
            {errorMessage("needed_date") && (
              <p
                id="request-needed_date-error"
                className="mt-1.5 text-xs font-semibold text-blood"
                role="alert"
              >
                {errorMessage("needed_date")}
              </p>
            )}
          </div>

          <Field
            name="hemoglobin"
            label={tx("Hemoglobin (g/dL) *")}
            error={errorMessage("hemoglobin")}
            help={tx("No report yet? The hospital can check it — ask them before you submit.")}
          >
            <input
              inputMode="decimal"
              maxLength={10}
              className="input min-h-12"
              placeholder={tx("e.g. 7.5")}
              value={form.hemoglobin}
              onChange={(event) => set("hemoglobin", event.target.value)}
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
              onChange={(event) => set("blood_component", event.target.value)}
            >
              <option value="whole_blood">{tx("Whole blood")}</option>
              <option value="platelets">{tx("Platelets")}</option>
              <option value="plasma">{tx("Plasma")}</option>
            </select>
          </Field>
        </div>
      </section>

      <section aria-labelledby="request-contact-title" className="mt-8 border-t border-line pt-6">
        <h2 id="request-contact-title" className="flex items-center gap-2.5 font-display text-xl font-bold text-ink">
          <span
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-tint font-display text-sm font-extrabold text-brand"
          >
            3
          </span>
          {tx("Contact details")}
        </h2>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          <Field
            name="contact_name"
            label={tx("Contact person's name *")}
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
            label={tx("Contact mobile *")}
            error={errorMessage("contact_phone")}
            help={tx(
              "A contact number is required for this form. Please do not add sensitive details beyond it.",
            )}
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
        </div>
      </section>
    </>
  );
}

export function OptionalFields({
  form,
  set,
  tx,
  errorMessage,
  open,
  onToggle,
}: RequestFieldsProps & { open: boolean; onToggle: (open: boolean) => void }) {
  return (
    <details
      open={open}
      onToggle={(event) => onToggle(event.currentTarget.open)}
      className="group mt-8 rounded-2xl border border-line bg-surface-2"
    >
      <summary className="focus-ring flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-4 py-3 text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">
        {tx("Additional information (optional)")}
        <ChevronDown
          className="h-5 w-5 shrink-0 text-ink-3 transition-transform group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>
      <div className="grid gap-5 border-t border-line p-4 sm:grid-cols-2">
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
    </details>
  );
}
