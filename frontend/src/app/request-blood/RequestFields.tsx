"use client";

// রক্তের অনুরোধের সব ঘর এক পাতায়। RequestBloodClient.tsx-এ state, ভ্যালিডেশন ও
// সাবমিট থাকে। আবশ্যক ঘর আগে, ঐচ্ছিকগুলো নিচের ভাঁজ করা অংশে।
import { isValidElement, cloneElement } from "react";
import type { ReactNode, ReactElement } from "react";
import { ChevronDown } from "lucide-react";
import { BLOOD_GROUPS, DISTRICTS, upazilasOf } from "@/data/constants";
import { todayDateOnly } from "@/lib/date";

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
  return (
    <>
      <section aria-labelledby="request-patient-title">
        <h2 id="request-patient-title" className="font-display text-xl font-bold text-ink">
          {tx("Patient and hospital:")}
        </h2>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          <div className="grid grid-cols-[3fr_2fr] gap-3 sm:col-span-2 sm:grid-cols-2 sm:gap-5">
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
          </div>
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
          <Field
            name="hemoglobin"
            label={tx("Hemoglobin (g/dL) *")}
            error={errorMessage("hemoglobin")}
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

      <section aria-labelledby="request-contact-title" className="mt-8 border-t border-line pt-6">
        <h2 id="request-contact-title" className="font-display text-xl font-bold text-ink">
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
              "A contact number is required for this form. Please do not add sensitive details beyond it.",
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
