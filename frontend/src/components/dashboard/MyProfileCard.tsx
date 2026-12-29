"use client";

// =============================================================
// MyProfileCard — প্রতিটি সদস্যের নিজের প্রোফাইল সম্পাদনা।
//
// আগে `profiles` টেবিলে UPDATE অনুমতি ছিল না, তাই সদস্য নিজের নাম
// বা রক্তের গ্রুপ বদলাতে পারতেন না। এখন সব পরিবর্তন যাচাইকৃত RPC
// `update_my_profile()` দিয়ে হয় — যা একসাথে profiles এবং সংশ্লিষ্ট
// donors রো আপডেট করে। role / org_id / member_no কখনো নিজে বদলানো যায় না।
// =============================================================

import { useState } from "react";
import { BadgeCheck, IdCard, Save } from "lucide-react";
import { BLOOD_GROUPS, DISTRICTS, upazilasOf } from "@/data/constants";
import { roleLabelBn } from "@/lib/roles";
import { useTr } from "@/lib/useLang";
import { dbErrorMessage } from "@/lib/dbError";
import { Card } from "@/components/ui/Card";
import { getBrowserClient } from "@/lib/supabase/lazy";

export type MyProfile = {
  full_name: string | null;
  blood_group: string | null;
  address: string | null;
  upazila: string | null;
  member_no: string | null;
  role: string | null;
};

export default function MyProfileCard({
  profile,
  onSaved,
}: {
  profile: MyProfile;
  onSaved: () => void;
}) {
  const { t: tx, lang } = useTr();

  type FormState = {
    full_name: string;
    blood_group: string;
    address: string;
    district: string;
    upazila: string;
  };

  const [form, setForm] = useState<FormState>({
    full_name: profile.full_name ?? "",
    blood_group: profile.blood_group ?? "",
    address: profile.address ?? "",
    district: DISTRICTS[0] ?? "সুনামগঞ্জ",
    upazila: profile.upazila ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving) return;
    const name = form.full_name.trim();
    if (name.length < 2 || name.length > 120) {
      setMessage({ ok: false, text: tx("নাম ২ থেকে ১২০ অক্ষরের মধ্যে হতে হবে।") });
      return;
    }
    setSaving(true);
    setMessage(null);
    setError(null);
    const supabase = await getBrowserClient();
    const { error: rpcError } = await supabase.rpc("update_my_profile", {
      p_full_name: name,
      p_blood_group: form.blood_group || null,
      p_address: form.address.trim() || null,
      p_upazila: form.upazila || null,
    });
    setSaving(false);
    if (rpcError) {
      setMessage({ ok: false, text: dbErrorMessage(rpcError, lang) });
      return;
    }
    setMessage({ ok: true, text: tx("প্রোফাইল সংরক্ষিত হয়েছে।") });
    onSaved();
  };

  return (
    <Card as="form" onSubmit={submit} className="p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-semibold text-ink">
          <IdCard className="h-4 w-4 text-brand" aria-hidden="true" />
          {tx("আমার তথ্য")}
        </h2>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {profile.member_no && (
            <span className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2.5 py-1 font-bold text-ink-2">
              <BadgeCheck className="h-3.5 w-3.5 text-success" aria-hidden="true" />
              {tx("সদস্য নম্বর")}: {profile.member_no}
            </span>
          )}
          <span className="rounded-full bg-tint px-2.5 py-1 font-bold text-on-tint">
            {tx(roleLabelBn(profile.role))}
          </span>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="myprofile-name" className="label">
            {tx("পূর্ণ নাম")} <span className="text-blood">*</span>
          </label>
          <input
            id="myprofile-name"
            className="input min-h-11"
            maxLength={120}
            required
            autoComplete="name"
            value={form.full_name}
            onChange={(e) => setForm({ ...form, full_name: e.target.value })}
          />
        </div>

        <div>
          <label htmlFor="myprofile-group" className="label">
            {tx("রক্তের গ্রুপ")}
          </label>
          <select
            id="myprofile-group"
            className="input min-h-11"
            value={form.blood_group}
            onChange={(e) => setForm({ ...form, blood_group: e.target.value })}
          >
            <option value="">{tx("নির্বাচন করুন")}</option>
            {BLOOD_GROUPS.map((group) => (
              <option key={group} value={group}>
                {group}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="myprofile-district" className="label">
            {tx("জেলা")}
          </label>
          <select
            id="myprofile-district"
            className="input min-h-11"
            value={form.district}
            onChange={(e) => setForm({ ...form, district: e.target.value, upazila: "" })}
          >
            {DISTRICTS.map((district) => (
              <option key={district} value={district}>
                {tx(district)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="myprofile-upazila" className="label">
            {tx("উপজেলা")}
          </label>
          <select
            id="myprofile-upazila"
            className="input min-h-11"
            value={form.upazila}
            onChange={(e) => setForm({ ...form, upazila: e.target.value })}
          >
            <option value="">{tx("নির্বাচন করুন")}</option>
            {upazilasOf(form.district).map((upazila) => (
              <option key={upazila} value={upazila}>
                {tx(upazila)}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="myprofile-address" className="label">
            {tx("ঠিকানা")}
          </label>
          <input
            id="myprofile-address"
            className="input min-h-11"
            maxLength={200}
            autoComplete="street-address"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="submit" disabled={saving} className="btn-primary min-h-11">
          <Save className="h-4 w-4" aria-hidden="true" />
          {saving ? tx("সংরক্ষণ হচ্ছে…") : tx("সংরক্ষণ করুন")}
        </button>
        {message && (
          <p
            role="status"
            className={`text-sm ${message.ok ? "text-success" : "text-blood"}`}
          >
            {message.text}
          </p>
        )}
      </div>

      {error && <p className="mt-2 text-sm text-blood">{error}</p>}

      <p className="mt-4 text-xs leading-relaxed text-ink-3">
        {tx(
          "নাম, রক্তের গ্রুপ ও ঠিকানা নিজে বদলাতে পারবেন। পদ (role), সংগঠন ও সদস্য নম্বর কেবল প্রতিষ্ঠাতা/সভাপতি বদলাতে পারেন। ফোন নম্বর বদলাতে OTP যাচাই লাগবে।",
        )}
      </p>
    </Card>
  );
}
