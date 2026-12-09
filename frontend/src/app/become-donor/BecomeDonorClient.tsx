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
  TriangleAlert,
  UserRound,
} from "lucide-react";
import DonorFormFields, { type FormState } from "./DonorFormFields";
import { createClient } from "@/lib/supabase/client";
import { BLOOD_GROUPS, DISTRICTS, upazilasOf, GENDERS } from "@/data/constants";
import { getEligibility } from "@/lib/donation";
import { scrollToPageTop } from "@/lib/motion";
import { useLang, useTr } from "@/lib/useLang";
import { dbErrorMessage } from "@/lib/dbError";
import { donorSchema, zodErrors } from "@/lib/validation";
import { normalizeBdPhone } from "@/lib/phone";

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
    const firstInvalid = document.querySelector<HTMLElement>(
      '[aria-invalid="true"]',
    );
    firstInvalid?.focus();
  }, [errors]);

  const set = (key: keyof FormState, value: string | boolean) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const onPhoto = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0] ?? null;
    if (selected && selected.size > 200 * 1024) {
      setServerError(
        tx("Image must be under 200KB. Please compress it and try again."),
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
        const response = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });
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
      if (error) throw Object.assign(new Error("submit"), { dbError: error });
      setDone(true);
      scrollToPageTop();
    } catch (submitError: unknown) {
      // কাঁচা Postgres এরর নয় — ব্যবহারকারীর বোঝার মতো বার্তা
      const dbErr = (submitError as { dbError?: unknown })?.dbError;
      setServerError(
        dbErr
          ? dbErrorMessage(dbErr as never, lang)
          : tx("নিবন্ধন সম্পন্ন হয়নি। ইন্টারনেট সংযোগ বা তথ্য একবার দেখে আবার চেষ্টা করুন।"),
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="container-page py-10 sm:py-16">
        <section
          className="border border-line bg-surface shadow-xs mx-auto max-w-xl rounded-2xl p-6 text-center shadow-sm sm:p-10"
          aria-live="polite"
        >
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-success-50 text-success ring-1 ring-success-200 dark:bg-success-950 dark:text-success-300 dark:ring-success-900/50">
            <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
          </span>
          <p className="eyebrow mx-auto mt-5">{tx("Registration received")}</p>
          <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            {tx("Thank you for stepping forward")}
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
              {tx("View donor directory")}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/" className="btn-outline min-h-12">
              {tx("Back home")}
            </Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="container-page py-7 sm:py-12">
      <div className="mx-auto max-w-4xl">
        <header className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-900 via-brand-700 to-brand-600 p-5 text-white shadow-card sm:p-8">
          <span
            className="pointer-events-none absolute -right-10 -top-16 h-52 w-52 rounded-full bg-surface blur-3xl"
            aria-hidden="true"
          />
          <div className="relative flex items-start gap-4 sm:gap-5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white ring-1 ring-white/25 sm:h-14 sm:w-14">
              <HeartHandshake
                className="h-6 w-6 sm:h-7 sm:w-7"
                aria-hidden="true"
              />
            </span>
            <div className="min-w-0">
              <span className="inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-bold tracking-wide text-white">
                {tx("Humanitarian initiative")}
              </span>
              <h1 className="mt-3 font-display text-2xl font-extrabold leading-tight tracking-tight sm:text-4xl">
                {tx("Register as a blood donor")}
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-white/80 sm:text-base sm:leading-7">
                {tx(
                  "Join the Sylhet blood donation network. Every registration can help save a life.",
                )}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-white/15 px-3 text-xs font-semibold text-white">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {tx("Private by default")}
                </span>
                <span className="inline-flex min-h-8 items-center rounded-full bg-white/15 px-3 text-xs font-semibold text-white">
                  {tx("You control public listing")}
                </span>
              </div>
            </div>
          </div>
        </header>

        <form
          onSubmit={submit}
          className="mt-5 space-y-5 sm:mt-7"
        >
          <DonorFormFields
            form={form}
            set={set}
            tx={tx}
            en={en}
            errors={errors}
            photo={photo}
            photoPreview={photoPreview}
            publicVisible={publicVisible}
            onPublicVisibleChange={setPublicVisible}
            onPhoto={onPhoto}
          />

          {serverError && (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-xl bg-blood-50 p-3 text-sm font-medium text-blood-900 ring-1 ring-blood-200 dark:bg-blood-950 dark:text-blood-200 dark:ring-blood-900/50"
            >
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="min-w-0 flex-1 break-words">{serverError}</span>
            </p>
          )}

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Link href="/" className="btn-outline min-h-12">
              {tx("Cancel")}
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary min-h-12 disabled:cursor-wait"
              aria-live="polite"
            >
              {submitting ? tx("Registering…") : tx("Complete registration")}
              {!submitting && (
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              )}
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
