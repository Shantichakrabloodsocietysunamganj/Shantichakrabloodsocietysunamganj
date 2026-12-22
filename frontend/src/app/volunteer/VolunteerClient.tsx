"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { SYLHET_DISTRICTS } from "@/data/constants";
import { useSubmissionLock } from "@/lib/useSubmissionLock";
import { useTr } from "@/lib/useLang";
import { volunteerSchema, zodErrors } from "@/lib/validation";
import { normalizeBdPhone } from "@/lib/phone";

// সিলেট বিভাগের সব উপজেলা (শুধু সুনামগঞ্জ নয়)
const ALL_UPAZILAS = SYLHET_DISTRICTS.flatMap((d) => [...d.upazilas]);

export default function VolunteerPage() {
  const { t: tx } = useTr();
  const supabase = createClient();
  const submission = useSubmissionLock();
  const [serverError, setServerError] = useState("");
  const [form, setForm] = useState({ full_name: "", phone: "", email: "", upazila: "", role: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setServerError("");
    const parsed = volunteerSchema.safeParse(form);
    if (!parsed.success) {
      setErrors(zodErrors(parsed.error));
      return;
    }
    if (!submission.acquire()) return;
    setSaving(true);
    try {
      const { error } = await supabase.from("volunteers").insert({
        full_name: parsed.data.full_name,
        phone: normalizeBdPhone(parsed.data.phone),
        email: parsed.data.email || null,
        upazila: parsed.data.upazila,
        role: parsed.data.role || null,
      });
      if (error) throw error;
      setDone(true);
    } catch {
      setServerError(tx("নিবন্ধনে সমস্যা হয়েছে"));
    } finally {
      submission.release();
      setSaving(false);
    }
  };

  if (done) {
    return (
      <div className="container-page py-20">
        <div className="mx-auto max-w-md card p-10 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 animate-pop items-center justify-center rounded-full bg-success-50 dark:bg-success-950 text-3xl">
            ✓
          </div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
            {tx("ধন্যবাদ")}
          </h1>
          <p className="mt-2 text-ink-2">
            {tx("The website accepted your volunteer application. Review, approval, or follow-up contact is not guaranteed.")}
          </p>
          <Link href="/" className="btn-primary mt-6">
            {tx("হোমে ফিরুন")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container-page py-10">
      <div className="mx-auto max-w-2xl">
        <header className="text-center">
          <span className="eyebrow">{tx("স্বেচ্ছাসেবক হোন")}</span>
          <h1 className="page-title mt-3">{tx("স্বেচ্ছাসেবক হিসেবে যুক্ত হোন")}</h1>
          <p className="mx-auto mt-4 max-w-xl text-ink-2">
            {tx("Volunteer participation may support community coordination; outcomes and responses are not guaranteed.")}
          </p>
          <p className="mx-auto mt-3 max-w-xl text-xs leading-6 text-ink-3">
            {tx("This form collects contact details. Please give only what is necessary.")}
          </p>
        </header>

        <form onSubmit={submit} aria-busy={saving} className="mt-8 card p-6 sm:p-8 space-y-4">
          {serverError && <p role="alert" className="rounded-xl bg-blood-50 p-3 text-sm text-blood dark:bg-blood-950">{serverError}</p>}
          {Object.keys(errors).length > 0 && (
            <div className="rounded-xl bg-blood-50 dark:bg-blood-950 p-3 text-sm font-medium text-blood dark:text-blood-300">
              {tx("অনুগ্রহ করে সব প্রয়োজনীয় তথ্য সঠিকভাবে দিন।")}
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="vol-name" className="label">{tx("পুরো নাম *")}</label>
              <input
              id="vol-name"
                required
                className="input"
                value={form.full_name}
                onChange={(e) => set("full_name", e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="vol-phone" className="label">{tx("মোবাইল *")}</label>
              <input
              id="vol-phone"
                required
                className="input"
                value={form.phone}
                onChange={(e) => set("phone", e.target.value)}
                placeholder="01XXXXXXXXX"
              />
            </div>
            <div>
              <label htmlFor="vol-email" className="label">{tx("ইমেইল")}</label>
              <input
              id="vol-email"
                className="input"
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="vol-upazila" className="label">{tx("উপজেলা")}</label>
              <select
                id="vol-upazila"
                className="input"
                value={form.upazila}
                onChange={(e) => set("upazila", e.target.value)}
              >
                <option value="">{tx("নির্বাচন করুন")}</option>
                {ALL_UPAZILAS.map((u) => (
                  <option key={u} value={u}>
                    {tx(u)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="vol-skill" className="label">{tx("আপনি কীভাবে সাহায্য করতে চান?")}</label>
            <input
              id="vol-skill"
              className="input"
              value={form.role}
              onChange={(e) => set("role", e.target.value)}
              placeholder={tx("যেমন: রক্তদাতা সমন্বয়, প্রচার, ইভেন্ট ব্যবস্থাপনা")}
            />
          </div>
          <button type="submit" disabled={saving} className="btn-primary w-full">
            {saving ? tx("পাঠানো হচ্ছে…") : tx("আবেদন জমা দিন")}
          </button>
        </form>
      </div>
    </div>
  );
}
