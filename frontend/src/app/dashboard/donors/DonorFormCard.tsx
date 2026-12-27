"use client";

// ডোনার যোগ/সম্পাদনার ফর্ম। dashboard/donors/page.tsx থেকে আলাদা করা —
// state, ভ্যালিডেশন ও Supabase কল পেজেই থাকে, এখানে শুধু ঘরগুলো।
import { Check } from "lucide-react";
import { BLOOD_GROUPS, DISTRICTS, GENDERS, upazilasOf } from "@/data/constants";
import { Card } from "@/components/ui/Card";

export type DonorForm = {
  id: string | null;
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
  is_verified: boolean;
  notes: string;
};

type Props = {
  form: DonorForm;
  setForm: (form: DonorForm) => void;
  staff: boolean;
  saving: boolean;
  t: (key: string) => string;
  onSubmit: (event: React.FormEvent) => void;
};

/** @param t ফাইল-স্কোপড অনুবাদক (@/lib/useLang) */
export default function DonorFormCard({
  form,
  setForm,
  staff,
  saving,
  t,
  onSubmit,
}: Props) {
  return (
          <Card as="form" onSubmit={onSubmit} className="space-y-4 p-5">
      <h2 className="font-semibold text-ink">
        {form.id ? t("ডোনার তথ্য সম্পাদনা") : t("নতুন ডোনার যোগ করুন")}
      </h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label htmlFor="donors-full-name" className="label">{t("পূর্ণ নাম")} *</label>
          <input
            id="donors-full-name"
            className="input py-2"
            value={form.full_name}
            onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            required
          />
        </div>
        <div>
          <label htmlFor="donors-phone" className="label">
            {t("মোবাইল নম্বর")}
            {form.id ? "" : " *"}
          </label>
          <input
            id="donors-phone"
            className="input py-2"
            type="tel"
            inputMode="tel"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder={form.id ? t("বদলাবেন না হলে ফাঁকা রাখুন") : "01XXXXXXXXX"}
            required={!form.id}
          />
          {form.id && (
            <p className="mt-1 text-xs text-ink-3">
              {t("ফাঁকা রাখলে বর্তমান নম্বর অপরিবর্তিত থাকবে।")}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="donors-blood-group" className="label">{t("রক্তের গ্রুপ")} *</label>
          <select
            id="donors-blood-group"
            className="input py-2"
            value={form.blood_group}
            onChange={(e) => setForm({ ...form, blood_group: e.target.value })}
            required
          >
            <option value="">{t("নির্বাচন করুন")}</option>
            {BLOOD_GROUPS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="donors-gender" className="label">{t("লিঙ্গ")}</label>
          <select
            id="donors-gender"
            className="input py-2"
            value={form.gender}
            onChange={(e) => setForm({ ...form, gender: e.target.value })}
          >
            <option value="">{t("নির্বাচন করুন")}</option>
            {GENDERS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="donors-age" className="label">{t("বয়স")}</label>
          <input
            id="donors-age"
            className="input py-2"
            type="number"
            min={18}
            max={65}
            value={form.age}
            onChange={(e) => setForm({ ...form, age: e.target.value })}
          />
        </div>
        <div>
          <label htmlFor="donors-last-donation-date" className="label">{t("শেষ রক্তদানের তারিখ")}</label>
          <input
            id="donors-last-donation-date"
            className="input py-2"
            type="date"
            value={form.last_donation_date}
            onChange={(e) => setForm({ ...form, last_donation_date: e.target.value })}
          />
        </div>
        <div>
          <label htmlFor="donors-district" className="label">{t("জেলা")} *</label>
          <select
            id="donors-district"
            className="input py-2"
            value={form.district}
            onChange={(e) => setForm({ ...form, district: e.target.value, upazila: "" })}
          >
            {DISTRICTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="donors-upazila" className="label">{t("উপজেলা")} *</label>
          <select
            id="donors-upazila"
            className="input py-2"
            value={form.upazila}
            onChange={(e) => setForm({ ...form, upazila: e.target.value })}
            required
          >
            <option value="">{t("নির্বাচন করুন")}</option>
            {upazilasOf(form.district).map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="donors-area" className="label">{t("এলাকা/ইউনিয়ন")}</label>
          <input
            id="donors-area"
            className="input py-2"
            value={form.area}
            onChange={(e) => setForm({ ...form, area: e.target.value })}
          />
        </div>
        <div>
          <label htmlFor="donors-notes" className="label">{t("নোট")}</label>
          <input
            id="donors-notes"
            className="input py-2"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />
        </div>
        <label className="flex items-center gap-2 pt-6 text-sm font-medium text-ink-2">
          <input
            type="checkbox"
            checked={form.is_available}
            onChange={(e) => setForm({ ...form, is_available: e.target.checked })}
            className="h-4 w-4 accent-blood-600"
          />
          {t("রক্তদানের জন্য উপলব্ধ")}
        </label>
        {staff && (
          <label className="flex items-center gap-2 pt-6 text-sm font-medium text-ink-2">
            <input
              type="checkbox"
              checked={form.is_verified}
              onChange={(e) => setForm({ ...form, is_verified: e.target.checked })}
              className="h-4 w-4 accent-brand-600"
            />
            {t("যাচাইকৃত ডোনার")}
          </label>
        )}
      </div>
      <button disabled={saving} className="btn-primary">
        <Check className="h-4 w-4" />
        {saving ? t("সংরক্ষণ হচ্ছে…") : form.id ? t("আপডেট করুন") : t("যোগ করুন")}
      </button>
    </Card>
  );
}
