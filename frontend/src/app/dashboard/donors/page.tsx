"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  Check,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
  Droplet,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isPartnerRole, isStaffRole } from "@/lib/roles";
import { BLOOD_GROUPS, DISTRICTS, GENDERS, upazilasOf } from "@/data/constants";
import { num } from "@/lib/format";
import { useTr } from "@/lib/useLang";
import { isValidBdPhone, normalizeBdPhone } from "@/lib/phone";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { LockKeyhole } from "lucide-react";

// =============================================================
// ডোনার ব্যবস্থাপনা — মডারেটর/পদাধিকারী: সব ডোনার
// সহযোগী সংগঠন: শুধু নিজের সংগঠনের ডোনার (DB RLS দ্বারা বাধ্যতামূলক)
// + সহযোগী সংগঠন নিজের সংগঠনের নাম/লোগো সম্পাদনা করতে পারেন
// =============================================================

type DonorRow = {
  id: string;
  full_name: string;
  blood_group: string;
  gender: string | null;
  age: number | null;
  district: string;
  upazila: string;
  area: string | null;
  last_donation_date: string | null;
  is_available: boolean;
  is_verified: boolean;
  notes: string | null;
  org_id: string | null;
  created_at: string;
};

type DonorForm = {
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

const EMPTY_FORM: DonorForm = {
  id: null,
  full_name: "",
  phone: "",
  blood_group: "",
  gender: "",
  age: "",
  district: DISTRICTS[0] ?? "সুনামগঞ্জ",
  upazila: "",
  area: "",
  last_donation_date: "",
  is_available: true,
  is_verified: false,
  notes: "",
};

const FIELDS =
  "id, full_name, blood_group, gender, age, district, upazila, area, last_donation_date, is_available, is_verified, notes, org_id, created_at";

export default function DonorsManagePage() {
  const { lang, t } = useTr();
  const confirmDialog = useConfirm();
  const supabase = createClient();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [allowed, setAllowed] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [role, setRole] = useState<string>("");
  const [myOrgId, setMyOrgId] = useState<string | null>(null);
  const [donors, setDonors] = useState<DonorRow[]>([]);
  const [revealedPhones, setRevealedPhones] = useState<Record<string, string>>({});
  const [phoneBusyId, setPhoneBusyId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [bgFilter, setBgFilter] = useState("");
  const [form, setForm] = useState<DonorForm>(EMPTY_FORM);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [org, setOrg] = useState<{ id: string; name: string; logo_url: string | null } | null>(
    null,
  );
  const [orgDraft, setOrgDraft] = useState({ name: "", logo_url: "" });
  const [orgSaving, setOrgSaving] = useState(false);

  const partner = isPartnerRole(role);
  const staff = isStaffRole(role);

  const load = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    setRevealedPhones({});
    if (!user) {
      router.push("/login");
      return;
    }
    const { data: profile } = await supabase
      .from("profiles")
      .select("role, org_id")
      .eq("id", user.id)
      .maybeSingle();
    const myRole = profile?.role ?? "member";
    const ok = isStaffRole(myRole) || isPartnerRole(myRole);
    setAllowed(ok);
    setUserId(user.id);
    setRole(myRole);
    setMyOrgId(profile?.org_id ?? null);
    if (!ok) {
      setLoading(false);
      return;
    }

    const { data } = await supabase
      .from("donors")
      .select(FIELDS)
      .order("full_name", { ascending: true })
      .limit(500);
    setDonors((data ?? []) as DonorRow[]);

    if (isPartnerRole(myRole) && profile?.org_id) {
      const { data: orgRow } = await supabase
        .from("organizations")
        .select("id, name, logo_url")
        .eq("id", profile.org_id)
        .maybeSingle();
      if (orgRow) {
        setOrg(orgRow as { id: string; name: string; logo_url: string | null });
        setOrgDraft({ name: orgRow.name, logo_url: orgRow.logo_url ?? "" });
      }
    }
    setLoading(false);
  }, [supabase, router]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return donors.filter(
      (d) =>
        (!bgFilter || d.blood_group === bgFilter) &&
        (!q ||
          d.full_name.toLowerCase().includes(q) ||
          (revealedPhones[d.id] ?? "").includes(q) ||
          d.upazila.toLowerCase().includes(q)),
    );
  }, [donors, search, bgFilter, revealedPhones]);

  const revealPhone = async (donorId: string) => {
    if (phoneBusyId) return;
    if (revealedPhones[donorId]) {
      setRevealedPhones((current) => {
        const next = { ...current };
        delete next[donorId];
        return next;
      });
      return;
    }
    setPhoneBusyId(donorId);
    const { data, error } = await supabase.rpc("get_donor_phone", { p_donor_id: donorId });
    setPhoneBusyId(null);
    if (error || typeof data !== "string") {
      setStatus(
        error?.code === "42900"
          ? t("ফোন নম্বর দেখার সীমা অতিক্রম হয়েছে।")
          : t("এই নম্বর দেখার অনুমতি নেই।"),
      );
      return;
    }
    setRevealedPhones((current) => ({ ...current, [donorId]: data }));
  };

  const startEdit = (d: DonorRow) => {
    setForm({
      id: d.id,
      full_name: d.full_name,
      phone: revealedPhones[d.id] ?? "",
      blood_group: d.blood_group,
      gender: d.gender ?? "",
      age: d.age != null ? String(d.age) : "",
      district: d.district,
      upazila: d.upazila,
      area: d.area ?? "",
      last_donation_date: d.last_donation_date ?? "",
      is_available: d.is_available,
      is_verified: d.is_verified,
      notes: d.notes ?? "",
    });
    setShowForm(true);
    setStatus(null);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || saving) return;
    if (
      !form.full_name.trim() ||
      !form.blood_group ||
      !form.upazila ||
      (!form.id && !form.phone.trim())
    ) {
      setStatus(t("নাম, রক্তের গ্রুপ ও উপজেলা দিন; নতুন ডোনারের জন্য ফোন নম্বরও প্রয়োজন।"));
      return;
    }
    const normalizedPhone = form.phone.trim() ? normalizeBdPhone(form.phone) : null;
    if (form.phone.trim() && (!isValidBdPhone(form.phone) || !normalizedPhone)) {
      setStatus(t("সঠিক বাংলাদেশি মোবাইল নম্বর দিন।"));
      return;
    }
    const phoneChanged = Boolean(
      form.id &&
        normalizedPhone &&
        normalizedPhone !== normalizeBdPhone(revealedPhones[form.id] ?? ""),
    );
    setSaving(true);
    setStatus(null);
    const payload = {
      full_name: form.full_name.trim(),
      blood_group: form.blood_group,
      gender: form.gender || null,
      age: form.age ? Number(form.age) : null,
      district: form.district,
      upazila: form.upazila,
      area: form.area.trim() || null,
      last_donation_date: form.last_donation_date || null,
      is_available: form.is_available,
      notes: form.notes.trim() || null,
    };

    if (form.id) {
      const { error: updateError } = await supabase
        .from("donors")
        .update({ ...payload, ...(staff ? { is_verified: form.is_verified } : {}) })
        .eq("id", form.id);
      if (updateError) {
        setSaving(false);
        setStatus(`{updateError.message}`);
        return;
      }
      if (phoneChanged && normalizedPhone) {
        const { error: phoneError } = await supabase.rpc("update_donor_phone", {
          p_donor_id: form.id,
          p_phone: normalizedPhone,
        });
        if (phoneError) {
          setSaving(false);
          setStatus(
            `{t("অন্যান্য তথ্য সংরক্ষিত হয়েছে, কিন্তু ফোন নম্বর বদলানো যায়নি।")} ${phoneError.message}`,
          );
          await load();
          return;
        }
      }
    } else {
      const { data: created, error: insertError } = await supabase
        .from("donors")
        .insert({
          ...payload,
          phone: normalizedPhone,
          ...(partner && myOrgId ? { org_id: myOrgId } : {}),
        })
        .select("id")
        .single();
      if (insertError) {
        setSaving(false);
        setStatus(`{insertError.message}`);
        return;
      }
      if (staff && form.is_verified && created?.id) {
        const { error: verifyError } = await supabase
          .from("donors")
          .update({ is_verified: true })
          .eq("id", created.id);
        if (verifyError) {
          setSaving(false);
          setStatus(`{t("ডোনার যোগ হয়েছে, কিন্তু যাচাইয়ের অবস্থা বদলানো যায়নি।")}`);
          await load();
          return;
        }
      }
    }

    setSaving(false);
    setStatus(form.id ? t("ডোনার তথ্য আপডেট হয়েছে।") : t("নতুন ডোনার যুক্ত হয়েছে।"));
    setForm(EMPTY_FORM);
    setShowForm(false);
    await load();
  };

  const toggleAvailable = async (d: DonorRow) => {
    const { error } = await supabase
      .from("donors")
      .update({ is_available: !d.is_available })
      .eq("id", d.id);
    if (error) setStatus(`${t("সমস্যা হয়েছে:")} ${error.message}`);
    else await load();
  };

  const remove = async (d: DonorRow) => {
    const ok = await confirmDialog({
      title: `${d.full_name} — ${t("এই ডোনারকে মুছবেন?")}`,
      description: t("দাতার রেকর্ডটি ট্র্যাশে যাবে — পরে ফেরত আনা যাবে।"),
      confirmLabel: t("মুছুন"),
      tone: "danger",
    });
    if (!ok) return;
    const { error } = await supabase.from("donors").delete().eq("id", d.id);
    if (error) setStatus(`${t("সমস্যা হয়েছে:")} ${error.message}`);
    else {
      setStatus(t("ডোনার মুছে ফেলা হয়েছে।"));
      await load();
    }
  };

  const saveOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!org || orgSaving) return;
    setOrgSaving(true);
    const { error } = await supabase.rpc("update_organization_profile", {
      p_org_id: org.id,
      p_name: orgDraft.name.trim(),
      p_logo_url: orgDraft.logo_url.trim() || null,
    });
    setOrgSaving(false);
    if (error) setStatus(`${t("সমস্যা হয়েছে:")} ${error.message}`);
    else {
      setStatus(t("সংগঠনের তথ্য সংরক্ষিত হয়েছে।"));
      await load();
    }
  };

  if (loading) return <div className="card h-80 animate-pulse" />;

  if (!allowed) {
    return (
      <div className="card p-10 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-surface-2 text-ink-3">
          <LockKeyhole className="h-5 w-5" strokeWidth={1.6} aria-hidden="true" />
        </span>
        <p className="mt-2 font-medium text-ink">{t("এই পাতায় প্রবেশাধিকার নেই")}</p>
        <p className="mt-1 text-sm text-ink-3">
          {t("ডোনার ব্যবস্থাপনা মডারেটর, পদাধিকারী ও সহযোগী সংগঠনেরা করতে পারেন।")}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-extrabold tracking-tight text-ink">
            <Droplet className="h-6 w-6 text-blood-600" />
            {t("ডোনার ব্যবস্থাপনা")}
          </h1>
          <p className="text-sm text-ink-2">
            {partner
              ? t("শুধু আপনার সংগঠনের ডোনাররা — নতুন যোগ করুন, তথ্য সম্পাদনা করুন।")
              : t("ডোনার যোগ/সম্পাদনা/অপসারণ — পাবলিক ডিরেক্টরিতে প্রতিফলিত হয়।")}
          </p>
        </div>
        <button
          onClick={() => {
            setForm(EMPTY_FORM);
            setShowForm((s) => !s);
            setStatus(null);
          }}
          className="btn-primary btn-sm"
        >
          {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showForm ? t("বাতিল") : t("নতুন ডোনার")}
        </button>
      </div>

      {status && (
        <p className="rounded-xl bg-tint px-4 py-3 text-sm font-medium text-brand-700">{status}</p>
      )}

      {/* সহযোগী সংগঠন: নিজের সংগঠনের নাম/লোগো */}
      {partner && org && (
        <form onSubmit={saveOrg} className="card space-y-3 p-5">
          <h2 className="flex items-center gap-2 font-semibold text-ink">
            <Building2 className="h-4 w-4 text-brand-600" />
            {t("আমার সংগঠন")}
          </h2>
          <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
            <div>
              <label className="label">{t("সংগঠনের নাম")}</label>
              <input
                className="input py-2"
                value={orgDraft.name}
                onChange={(e) => setOrgDraft({ ...orgDraft, name: e.target.value })}
              />
            </div>
            <div>
              <label className="label">{t("লোগো (ছবির লিংক)")}</label>
              <input
                className="input py-2"
                placeholder="https://…"
                value={orgDraft.logo_url}
                onChange={(e) => setOrgDraft({ ...orgDraft, logo_url: e.target.value })}
              />
            </div>
            <button disabled={orgSaving} className="btn-primary btn-sm mt-auto">
              <Check className="h-4 w-4" />
              {orgSaving ? t("সংরক্ষণ…") : t("সংরক্ষণ")}
            </button>
          </div>
        </form>
      )}

      {/* যোগ/সম্পাদনা ফর্ম */}
      {showForm && (
        <form onSubmit={submit} className="card space-y-4 p-5">
          <h2 className="font-semibold text-ink">
            {form.id ? t("ডোনার তথ্য সম্পাদনা") : t("নতুন ডোনার যোগ করুন")}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="label">{t("পূর্ণ নাম")} *</label>
              <input
                className="input py-2"
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label">
                {t("মোবাইল নম্বর")}
                {form.id ? "" : " *"}
              </label>
              <input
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
              <label className="label">{t("রক্তের গ্রুপ")} *</label>
              <select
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
              <label className="label">{t("লিঙ্গ")}</label>
              <select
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
              <label className="label">{t("বয়স")}</label>
              <input
                className="input py-2"
                type="number"
                min={18}
                max={65}
                value={form.age}
                onChange={(e) => setForm({ ...form, age: e.target.value })}
              />
            </div>
            <div>
              <label className="label">{t("শেষ রক্তদানের তারিখ")}</label>
              <input
                className="input py-2"
                type="date"
                value={form.last_donation_date}
                onChange={(e) => setForm({ ...form, last_donation_date: e.target.value })}
              />
            </div>
            <div>
              <label className="label">{t("জেলা")} *</label>
              <select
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
              <label className="label">{t("উপজেলা")} *</label>
              <select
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
              <label className="label">{t("এলাকা/ইউনিয়ন")}</label>
              <input
                className="input py-2"
                value={form.area}
                onChange={(e) => setForm({ ...form, area: e.target.value })}
              />
            </div>
            <div>
              <label className="label">{t("নোট")}</label>
              <input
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
        </form>
      )}

      {/* ফিল্টার */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" />
          <input
            className="input w-64 py-2 pl-9"
            placeholder={t("নাম, ফোন বা উপজেলা খুঁজুন…")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="input w-36 py-2"
          value={bgFilter}
          onChange={(e) => setBgFilter(e.target.value)}
        >
          <option value="">{t("সব গ্রুপ")}</option>
          {BLOOD_GROUPS.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
        <span className="text-xs text-ink-3">
          {num(filtered.length, lang)} {t("জন ডোনার")}
        </span>
      </div>

      {/* ডোনার তালিকা */}
      <div className="card divide-y divide-line overflow-hidden dark:divide-white/10">
        {filtered.map((d) => (
          <div key={d.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blood-50 font-display text-sm font-bold text-blood-600">
              {d.blood_group}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">
                {d.full_name}
                {!d.is_available && (
                  <span className="ml-2 rounded-full bg-surface-2 px-2 py-0.5 text-xs font-bold text-ink-3 dark:bg-surface">
                    {t("অনুপলব্ধ")}
                  </span>
                )}
                {d.is_verified && (
                  <span className="ml-2 rounded-full bg-success-50 px-2 py-0.5 text-xs font-bold text-success-700">
                    ✓ {t("যাচাইকৃত")}
                  </span>
                )}
              </p>
              <p className="text-xs text-ink-3">
                {revealedPhones[d.id] ? `${revealedPhones[d.id]} · ` : `${t("ফোন গোপন")} · `}
                {d.upazila}
                {d.area ? ` · ${d.area}` : ""}
                {d.gender ? ` · ${d.gender}` : ""}
                {d.age ? ` · ${num(d.age, lang)}` : ""}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => revealPhone(d.id)}
                disabled={phoneBusyId !== null && phoneBusyId !== d.id}
                className="inline-flex items-center gap-1 rounded-lg bg-surface-2 px-2.5 py-1.5 text-xs font-semibold text-ink-2 transition hover:bg-tint hover:text-brand-700 dark:bg-surface"
                title={revealedPhones[d.id] ? t("নম্বর লুকান") : t("নম্বর দেখুন (অডিট হবে)")}
              >
                {phoneBusyId === d.id ? (
                  t("লোড হচ্ছে…")
                ) : revealedPhones[d.id] ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5" />
                    {t("লুকান")}
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" />
                    {t("ফোন")}
                  </>
                )}
              </button>
              <button
                onClick={() => toggleAvailable(d)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  d.is_available
                    ? "bg-success-50 text-success-700 hover:bg-success-100"
                    : "bg-surface-2 text-ink-3 hover:bg-success-50 hover:text-success-700 dark:bg-surface"
                }`}
              >
                {d.is_available ? t("উপলব্ধ") : t("অনুপলব্ধ")}
              </button>
              <button
                onClick={() => startEdit(d)}
                className="rounded-lg bg-surface-2 p-1.5 text-ink-2 transition hover:bg-tint hover:text-brand-700 dark:bg-surface"
                title={t("সম্পাদনা")}
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => remove(d)}
                className="rounded-lg bg-surface-2 p-1.5 text-ink-2 transition hover:bg-blood-50 hover:text-blood-600 dark:bg-surface"
                title={t("মুছুন")}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <p className="p-10 text-center text-sm text-ink-3">{t("কোনো ডোনার পাওয়া যায়নি")}</p>
        )}
      </div>

      <p className="text-xs text-ink-3">
        {t(
          "নিরাপত্তা: ডোনারদের ফোন নম্বর পাবলিকভাবে কখনো দেখানো হয় না — শুধু অনুমোদিত সদস্যরা দেখতে পারেন। সহযোগী সংগঠন শুধু নিজের সংগঠনের ডোনার দেখেন ও পরিবর্তন করতে পারেন।",
        )}
      </p>
    </div>
  );
}
