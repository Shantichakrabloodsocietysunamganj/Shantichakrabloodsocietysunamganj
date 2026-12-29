"use client";

import { useSubmissionLock } from "@/lib/useSubmissionLock";

import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  HeartHandshake,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import DonorFormFields, { type FormState } from "./DonorFormFields";
import Reveal from "@/components/Reveal";
import { Card, CardBody } from "@/components/ui/Card";
import { Callout } from "@/components/ui/Callout";
import { Badge } from "@/components/ui/Badge";
import { Timeline } from "@/components/ui/Timeline";
import { scrollToPageTop } from "@/lib/motion";
import { useLang, useTr } from "@/lib/useLang";
import { dbErrorMessage } from "@/lib/dbError";

import { normalizeBdPhone } from "@/lib/phone";

export default function BecomeDonorPage() {
  const { t: tx } = useTr();
  // Supabase ক্লায়েন্ট শুধু সাবমিটের সময়ই লোড হয় — প্রথম পেইন্ট হালকা থাকে।
  const getClient = useMemo(
    () => async () => {
      const { createClient } = await import("@/lib/supabase/client");
      return createClient();
    },
    [],
  );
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
  const [errors, setErrors] = useState<Record<string, string>>({});
  const submission = useSubmissionLock();
  const [submitting, setSubmitting] = useState(false);
  const [publicVisible, setPublicVisible] = useState(false);
  const [done, setDone] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  /**
   * নিবন্ধনের সারিটি কখনো নিজের অ্যাকাউন্টের সাথে যুক্ত করা হয় না।
   *
   * প্রতিষ্ঠাতার নিয়ম (২০২৬-১২-১২): "সাধারণ কেউ অ্যাকাউন্ট খুললে সে কিছুই
   * দেখবে না।" কিন্তু আগে লগইন-করা যে কেউ এই ফর্ম দিয়ে `user_id = নিজের`
   * বসিয়ে একটি দাতা-সারি বানাতে পারত, আর ওই সারিতে ফোন নম্বর থাকে —
   * অর্থাৎ নিজের জন্য বানানো সারিটির ফোনটি সে পড়তে পারত (RLS: `user_id =
   * auth.uid()`)। এখন নতুন সারি সর্বদা "অনুমোদনের অপেক্ষায়" থাকে; পদাধিকারী
   * চাইলে পরে সেটি অ্যাকাউন্টের সাথে যুক্ত করতে পারেন। ফোন দেখার নিয়ম
   * কোথাও ঢিল হয়নি।
   */
  const userId: string | null = null;

  useEffect(() => {
    const firstInvalid = document.querySelector<HTMLElement>(
      '[aria-invalid="true"]',
    );
    firstInvalid?.focus();
  }, [errors]);

  const set = (key: keyof FormState, value: string | boolean) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setServerError(null);
    setErrors({});
    // যাচাইয়ের স্কিমা ও zod শুধু সাবমিটের সময় লোড হয় — প্রথম বান্ডলে থাকে না।
    const { donorSchema, zodErrors } = await import("@/lib/validation");
    const parsed = donorSchema.safeParse(form);
    if (!parsed.success) {
      setErrors(zodErrors(parsed.error));
      return;
    }

    if (!submission.acquire()) return;
    setSubmitting(true);
    try {
      const supabase = await getClient();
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
      const dbErr = (submitError as { dbError?: { code?: string } })?.dbError;
      /**
       * একই অ্যাকাউন্টের দ্বিতীয় দাতা-সারি এখন অনুমোদিত নয় (ডুপ্লিকেট জমা
       * দাতা-সংখ্যা ফুলিয়ে দিচ্ছিল)। তখন জেনেরিক "এটি আগেই আছে" নয় —
       * ব্যবহারকারীকে বলতে হবে ইতিমধ্যেই নিবন্ধিত, আর কী করতে হবে।
       */
      setServerError(
        dbErr?.code === "23505" && userId
          ? tx("আপনি ইতিমধ্যেই রক্তদাতা হিসেবে নিবন্ধিত — নতুন করে নিবন্ধন লাগবে না। তথ্য বদলাতে প্রোফাইল থেকে সম্পাদনা করুন।")
          : dbErr
            ? dbErrorMessage(dbErr as never, lang)
            : tx("নিবন্ধন সম্পন্ন হয়নি। ইন্টারনেট সংযোগ বা তথ্য একবার দেখে আবার চেষ্টা করুন।"),
      );
    } finally {
      submission.release();
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="container-page py-10 sm:py-16">
        <Reveal variant="scale">
        <Card className="mx-auto max-w-xl text-center" aria-live="polite">
        <CardBody>
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-success-50 text-success ring-1 ring-success-200 dark:bg-success-950 dark:text-success-300 dark:ring-success-900/50">
            <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
          </span>
          <Badge tone="success" className="mx-auto mt-5">{tx("Registration received")}</Badge>
          <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            {tx("Thank you for stepping forward")}
          </h1>
          <p className="mt-3 leading-7 text-ink-2">
            {en
              ? publicVisible
                ? "Your name, blood group and area will appear in the public donor list. Your phone number stays hidden."
                : "Your details are saved with us but will not appear in the public donor list."
              : publicVisible
                ? "আপনার নাম, রক্তের গ্রুপ ও এলাকা প্রকাশ্য দাতা তালিকায় দেখা যাবে। আপনার ফোন নম্বর গোপন থাকবে।"
                : "আপনার তথ্য আমাদের কাছে সংরক্ষিত থাকবে, তবে প্রকাশ্য দাতা তালিকায় দেখা যাবে না।"}
          </p>
          <section
            aria-labelledby="donor-next-title"
            className="mt-6 rounded-2xl border border-line bg-surface-2 p-4 text-left"
          >
            <h2 id="donor-next-title" className="font-bold text-ink">
              {tx("এরপর কী হবে")}
            </h2>
            <Timeline
              className="mt-4"
              items={[
                {
                  title: tx("স্বেচ্ছাসেবক দল আপনার তথ্য দেখছেন"),
                  description: tx(
                    "আপনি প্রকাশ্য তালিকায় থাকতে রাজি দিলে নাম, গ্রুপ ও এলাকা দেখা যাবে — ফোন নম্বর কখনো নয়।",
                  ),
                  tone: "done",
                },
                {
                  title: tx("রক্তের প্রয়োজন হলে যোগাযোগ"),
                  description: tx(
                    "কাছাকাছি কোনো অনুরোধ এলে আমাদের স্বেচ্ছাসেবকেরা ফোন বা মেসেজে জানতে পারেন। সাড়া দেওয়া আপনার সিদ্ধান্ত।",
                  ),
                  tone: "active",
                },
                {
                  title: tx("রক্তদান শেষে সনদ"),
                  description: tx(
                    "রক্তদান সম্পন্ন হলে সাইট থেকে সনদ তৈরি করে রাখতে পারবেন।",
                  ),
                  tone: "pending",
                },
              ]}
            />
          </section>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link href="/donors" className="btn-primary min-h-12">
              {tx("View donor directory")}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/" className="btn-outline min-h-12">
              {tx("Back home")}
            </Link>
          </div>
          </CardBody>
        </Card>
        </Reveal>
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
          <div className="relative flex flex-col items-start gap-4 sm:flex-row sm:gap-5">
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
              <p className="mt-3 max-w-2xl text-sm leading-6 text-white sm:text-base sm:leading-7">
                {tx(
                  "Join the Sylhet donor-information network. Your registration may support volunteer coordination; donor availability and patient outcomes cannot be guaranteed.",
                )}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-white/15 px-3 text-xs font-semibold text-white">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {tx("Public listing is optional in this form")}
                </span>
                <Link href="/eligibility" className="inline-flex min-h-11 items-center rounded-full bg-white px-4 text-sm font-semibold text-brand-900">{en ? "Check eligibility →" : "যোগ্যতা যাচাই করুন →"}</Link>
              </div>
            </div>
          </div>
        </header>

        <nav className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label={en ? "Jump to section" : "ফর্মের অংশ বাছুন"}>
          {["form", "location", "availability", "privacy"].map((key,i) => <a key={key} className="flex min-h-11 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-sm font-semibold hover:bg-tint" href={`#donor-${key}-heading`}>
            <span className="font-mono text-brand">0{i+1}</span>
            {(en ? ["Personal details","Location","Availability","Privacy"] : ["পরিচয়","ঠিকানা","প্রাপ্যতা","গোপনীয়তা"])[i]}</a>)}
        </nav>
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
            publicVisible={publicVisible}
            onPublicVisibleChange={setPublicVisible}
          />

          {serverError && (
            <Callout tone="blood" title={tx("জমা দেওয়া হয়নি")}>
              {serverError}
            </Callout>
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
