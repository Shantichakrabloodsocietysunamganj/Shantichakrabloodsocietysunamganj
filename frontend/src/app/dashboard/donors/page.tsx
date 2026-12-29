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
import DonorList, { type DonorRow } from "./DonorList";
import DonorFormCard, { type DonorForm } from "./DonorFormCard";
import { canReadDonorDirectory, isPartnerRole, isStaffRole } from "@/lib/roles";
import { BLOOD_GROUPS, DISTRICTS, GENDERS, upazilasOf } from "@/data/constants";
import { num } from "@/lib/format";
import { useTr } from "@/lib/useLang";
import { dbErrorMessage } from "@/lib/dbError";
import { StatusLine, type StatusKind } from "@/components/ui/StatusLine";
import { Card, CardBody } from "@/components/ui/Card";
import { FormField } from "@/components/ui/FormField";
import SearchField from "@/components/ui/SearchField";
import { isValidBdPhone, normalizeBdPhone } from "@/lib/phone";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { LockKeyhole } from "lucide-react";

// =============================================================
// ডোনার ব্যবস্থাপনা — মডারেটর/পদাধিকারী: সব ডোনার
// সহযোগী সংগঠন: শুধু নিজের সংগঠনের ডোনার (DB RLS দ্বারা বাধ্যতামূলক)
// + সহযোগী সংগঠন নিজের সংগঠনের নাম/লোগো সম্পাদনা করতে পারেন
// =============================================================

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
  // Supabase ক্লায়েন্ট চাহিদা-অনুযায়ী লোড হয় — প্রথম পেইন্ট হালকা থাকে।
  const getClient = useMemo(
    () => async () => {
      const { createClient } = await import("@/lib/supabase/client");
      return createClient();
    },
    [],
  );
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
  const [status, setStatus] = useState<{ kind: StatusKind; text: string } | null>(null);
  const [org, setOrg] = useState<{ id: string; name: string; logo_url: string | null } | null>(
    null,
  );
  const [orgDraft, setOrgDraft] = useState({ name: "", logo_url: "" });
  const [orgSaving, setOrgSaving] = useState(false);

  const partner = isPartnerRole(role);
  const staff = isStaffRole(role);

  const load = useCallback(async () => {
    const supabase = await getClient();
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
    const ok = canReadDonorDirectory(myRole) || isPartnerRole(myRole);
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
      // নিজের সংগঠনের নাম/লোগো — নিরাপদ RPC থেকে (শুধু নিজের org_id)।
      const { data: orgRows } = await supabase.rpc("get_partner_org_picker");
      const orgRow = ((orgRows ?? []) as {
        id: string;
        name: string;
        logo_url: string | null;
      }[]).find((row) => row.id === profile.org_id);
      if (orgRow) {
        setOrg(orgRow);
        setOrgDraft({ name: orgRow.name, logo_url: orgRow.logo_url ?? "" });
      }
    }
    setLoading(false);
  }, [getClient, router]);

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
    const supabase = await getClient();
    const { data, error } = await supabase.rpc("get_donor_phone", { p_donor_id: donorId });
    setPhoneBusyId(null);
    if (error || typeof data !== "string") {
      setStatus({
        kind: "error",
        text: error?.code === "42900"
          ? t("ফোন নম্বর দেখার সীমা অতিক্রম হয়েছে।")
          : t("এই নম্বর দেখার অনুমতি নেই।"),
      });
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
      setStatus({
        kind: "info",
        text: t("নাম, রক্তের গ্রুপ ও উপজেলা দিন; নতুন ডোনারের জন্য ফোন নম্বরও প্রয়োজন।"),
      });
      return;
    }
    const normalizedPhone = form.phone.trim() ? normalizeBdPhone(form.phone) : null;
    if (form.phone.trim() && (!isValidBdPhone(form.phone) || !normalizedPhone)) {
      setStatus({ kind: "info", text: t("সঠিক বাংলাদেশি মোবাইল নম্বর দিন।") });
      return;
    }
    const phoneChanged = Boolean(
      form.id &&
        normalizedPhone &&
        normalizedPhone !== normalizeBdPhone(revealedPhones[form.id] ?? ""),
    );
    setSaving(true);
    setStatus(null);
    const supabase = await getClient();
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
        setStatus({ kind: "error", text: dbErrorMessage(updateError, lang) });
        return;
      }
      if (phoneChanged && normalizedPhone) {
        const { error: phoneError } = await supabase.rpc("update_donor_phone", {
          p_donor_id: form.id,
          p_phone: normalizedPhone,
        });
        if (phoneError) {
          setSaving(false);
          setStatus({
            kind: "error",
            text: `${t("অন্যান্য তথ্য সংরক্ষিত হয়েছে, কিন্তু ফোন নম্বর বদলানো যায়নি।")} ${dbErrorMessage(phoneError, lang)}`,
           });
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
        setStatus({ kind: "error", text: dbErrorMessage(insertError, lang) });
        return;
      }
      if (staff && form.is_verified && created?.id) {
        const { error: verifyError } = await supabase
          .from("donors")
          .update({ is_verified: true })
          .eq("id", created.id);
        if (verifyError) {
          setSaving(false);
          setStatus({ kind: "error", text: t("ডোনার যোগ হয়েছে, কিন্তু যাচাইয়ের অবস্থা বদলানো যায়নি।") });
          await load();
          return;
        }
      }
    }

    setSaving(false);
    setStatus({
        kind: "ok",
        text: form.id ? t("ডোনার তথ্য আপডেট হয়েছে।") : t("নতুন ডোনার যুক্ত হয়েছে।"),
      });
    setForm(EMPTY_FORM);
    setShowForm(false);
    await load();
  };

  const toggleAvailable = async (d: DonorRow) => {
    const supabase = await getClient();
    const { error } = await supabase
      .from("donors")
      .update({ is_available: !d.is_available })
      .eq("id", d.id);
    if (error) setStatus({ kind: "error", text: dbErrorMessage(error, lang) });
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
    const supabase = await getClient();
    const { error } = await supabase.from("donors").delete().eq("id", d.id);
    if (error) setStatus({ kind: "error", text: dbErrorMessage(error, lang) });
    else {
      setStatus({ kind: "ok", text: t("ডোনার মুছে ফেলা হয়েছে।") });
      await load();
    }
  };

  const saveOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!org || orgSaving) return;
    setOrgSaving(true);
    const supabase = await getClient();
    const { error } = await supabase.rpc("update_organization_profile", {
      p_org_id: org.id,
      p_name: orgDraft.name.trim(),
      p_logo_url: orgDraft.logo_url.trim() || null,
    });
    setOrgSaving(false);
    if (error) setStatus({ kind: "error", text: dbErrorMessage(error, lang) });
    else {
      setStatus({ kind: "ok", text: t("সংগঠনের তথ্য সংরক্ষিত হয়েছে।") });
      await load();
    }
  };

  if (loading) return <div className="card h-80 animate-pulse" />;

  if (!allowed) {
    return (
      <Card className="p-10 text-center">
        <CardBody>
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-surface-2 text-ink-3">
          <LockKeyhole className="h-5 w-5" strokeWidth={1.6} aria-hidden="true" />
        </span>
        <p className="mt-2 font-medium text-ink">{t("এই পাতায় প্রবেশাধিকার নেই")}</p>
        <p className="mt-1 text-sm text-ink-3">
          {t("ডোনার ব্যবস্থাপনা মডারেটর, পদাধিকারী ও সহযোগী সংগঠনেরা করতে পারেন।")}
        </p>
        </CardBody>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-extrabold tracking-tight text-ink">
            <Droplet className="h-6 w-6 text-blood" />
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
        <StatusLine kind={status.kind}>{status.text}</StatusLine>
      )}

      {/* সহযোগী সংগঠন: নিজের সংগঠনের নাম/লোগো */}
      {partner && org && (
        <Card>
        <CardBody className="space-y-3 p-5">
        <form onSubmit={saveOrg}>
          <h2 className="flex items-center gap-2 font-semibold text-ink">
            <Building2 className="h-4 w-4 text-brand" />
            {t("আমার সংগঠন")}
          </h2>
          <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
            <FormField label={t("সংগঠনের নাম")} htmlFor="donors-name">
              <input
                id="donors-name"
                className="input py-2"
                value={orgDraft.name}
                onChange={(e) => setOrgDraft({ ...orgDraft, name: e.target.value })}
              />
            </FormField>
            <FormField label={t("লোগো (ছবির লিংক)")} htmlFor="donors-logo-url">
              <input
                id="donors-logo-url"
                className="input py-2"
                placeholder="https://…"
                value={orgDraft.logo_url}
                onChange={(e) => setOrgDraft({ ...orgDraft, logo_url: e.target.value })}
              />
            </FormField>
            <button disabled={orgSaving} className="btn-primary btn-sm mt-auto">
              <Check className="h-4 w-4" />
              {orgSaving ? t("সংরক্ষণ…") : t("সংরক্ষণ")}
            </button>
          </div>
        </form>
        </CardBody>
        </Card>
      )}

      {/* যোগ/সম্পাদনা ফর্ম */}
      {showForm && (
        <DonorFormCard
          form={form}
          setForm={setForm}
          staff={staff}
          saving={saving}
          t={t}
          onSubmit={submit}
        />
      )}

      {/* ফিল্টার */}
      <div className="flex flex-wrap items-center gap-2">
        <SearchField
          placeholder={t("নাম, ফোন বা উপজেলা খুঁজুন…")}
          value={search}
          onChange={(value) => setSearch(value)}
          className="w-64"
        />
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
      <DonorList
        rows={filtered}
        lang={lang}
        t={t}
        revealed={revealedPhones}
        busyId={phoneBusyId}
        onReveal={revealPhone}
        onToggleAvailable={toggleAvailable}
        onEdit={startEdit}
        onRemove={remove}
      />


      <p className="text-xs text-ink-3">
        {t(
          "নিরাপত্তা: ডোনারদের ফোন নম্বর পাবলিকভাবে কখনো দেখানো হয় না — শুধু অনুমোদিত সদস্যরা দেখতে পারেন। সহযোগী সংগঠন শুধু নিজের সংগঠনের ডোনার দেখেন ও পরিবর্তন করতে পারেন।",
        )}
      </p>
    </div>
  );
}
