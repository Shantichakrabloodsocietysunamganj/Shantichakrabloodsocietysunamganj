"use client";

import { useState } from "react";
import Link from "next/link";
import { BLOOD_GROUPS, DISTRICTS, SYLHET_DISTRICTS } from "@/data/constants";
import { useSubmissionLock } from "@/lib/useSubmissionLock";
import { useTr } from "@/lib/useLang";
import { Card, CardBody } from "@/components/ui/Card";
import { Callout } from "@/components/ui/Callout";
import { FormField } from "@/components/ui/FormField";
import { normalizeBdPhone } from "@/lib/phone";

// সিলেট বিভাগের সব উপজেলা (শুধু সুনামগঞ্জ নয়)
const ALL_UPAZILAS = SYLHET_DISTRICTS.flatMap((d) => [...d.upazilas]);

export default function VolunteerPage() {
  const { t: tx } = useTr();
  const submission = useSubmissionLock();
  const [serverError, setServerError] = useState("");
  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    email: "",
    upazila: "",
    role: "",
    blood_group: "",
    district: "",
    skills: "",
    availability: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setServerError("");
    // যাচাইয়ের স্কিমা ও zod শুধু সাবমিটের সময় লোড হয় — প্রথম বান্ডলে থাকে না।
    const { volunteerSchema, zodErrors } = await import("@/lib/validation");
    const parsed = volunteerSchema.safeParse(form);
    if (!parsed.success) {
      setErrors(zodErrors(parsed.error));
      return;
    }
    if (!submission.acquire()) return;
    setSaving(true);
    try {
      // Supabase ক্লায়েন্ট শুধু সাবমিটে — পেজের প্রাথমিক বান্ডলে থাকে না।
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      // status is deliberately not sent: applications land as
      // 'pending' (column default + RLS policy) until an officer
      // approves them in /admin/volunteers.
      const { error } = await supabase.from("volunteers").insert({
        full_name: parsed.data.full_name,
        phone: normalizeBdPhone(parsed.data.phone),
        email: parsed.data.email || null,
        upazila: parsed.data.upazila,
        role: parsed.data.role || null,
        blood_group: parsed.data.blood_group || null,
        district: parsed.data.district || null,
        skills: parsed.data.skills || null,
        availability: parsed.data.availability || null,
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
        <Card className="mx-auto max-w-md p-10 text-center">
          <CardBody>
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
          </CardBody>
        </Card>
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
          <div className="mx-auto mt-3 max-w-xl">
            <Callout tone="info">
              {tx("This form collects contact details. Please give only what is necessary.")}
            </Callout>
          </div>
        </header>

        <Card className="mt-8">
        <CardBody className="space-y-4 p-6 sm:p-8">
        <form onSubmit={submit} aria-busy={saving}>
          {serverError && <Callout tone="blood">{serverError}</Callout>}
          {Object.keys(errors).length > 0 && (
            <Callout tone="blood" title={tx("অনুগ্রহ করে সব প্রয়োজনীয় তথ্য সঠিকভাবে দিন।")} />
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label={tx("পুরো নাম *")} htmlFor="vol-name" required>
              <input
                id="vol-name"
                required
                className="input"
                value={form.full_name}
                onChange={(e) => set("full_name", e.target.value)}
              />
            </FormField>
            <FormField label={tx("মোবাইল *")} htmlFor="vol-phone" required>
              <input
                id="vol-phone"
                required
                className="input"
                value={form.phone}
                onChange={(e) => set("phone", e.target.value)}
                placeholder="01XXXXXXXXX"
              />
            </FormField>
            <FormField label={tx("ইমেইল")} htmlFor="vol-email">
              <input
                id="vol-email"
                className="input"
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
              />
            </FormField>
            <FormField label={tx("উপজেলা")} htmlFor="vol-upazila">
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
            </FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label={tx("জেলা")} htmlFor="vol-district">
              <select
                id="vol-district"
                className="input"
                value={form.district}
                onChange={(e) => set("district", e.target.value)}
              >
                <option value="">{tx("নির্বাচন করুন")}</option>
                {DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {tx(d)}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label={tx("রক্তের গ্রুপ")} htmlFor="vol-blood">
              <select
                id="vol-blood"
                className="input"
                value={form.blood_group}
                onChange={(e) => set("blood_group", e.target.value)}
              >
                <option value="">{tx("নির্বাচন করুন")}</option>
                {BLOOD_GROUPS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
          <FormField label={tx("দক্ষতা ও অভিজ্ঞতা")} htmlFor="vol-skills" hint={tx("যেমন: প্রচার, ছবি তোলা, রক্তদাতা সমন্বয়")}>
            <input
              id="vol-skills"
              className="input"
              value={form.skills}
              onChange={(e) => set("skills", e.target.value)}
            />
          </FormField>
          <FormField label={tx("সময় দিতে পারবেন")} htmlFor="vol-availability" hint={tx("যেমন: সপ্তাহান্তে, বিকেলে")}>
            <input
              id="vol-availability"
              className="input"
              value={form.availability}
              onChange={(e) => set("availability", e.target.value)}
            />
          </FormField>
          <FormField label={tx("আপনি কীভাবে সাহায্য করতে চান?")} htmlFor="vol-skill" hint={tx("যেমন: রক্তদাতা সমন্বয়, প্রচার, ইভেন্ট ব্যবস্থাপনা")}>
            <input
              id="vol-skill"
              className="input"
              value={form.role}
              onChange={(e) => set("role", e.target.value)}
              placeholder={tx("যেমন: রক্তদাতা সমন্বয়, প্রচার, ইভেন্ট ব্যবস্থাপনা")}
            />
          </FormField>
          <button type="submit" disabled={saving} className="btn-primary min-h-12 w-full">
            {saving ? tx("পাঠানো হচ্ছে…") : tx("আবেদন জমা দিন")}
          </button>
        </form>
        </CardBody>
        </Card>
      </div>
    </div>
  );
}
