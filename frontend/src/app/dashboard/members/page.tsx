"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, ShieldCheck, UserCog, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { roleHas, roleLabelBn, type Role } from "@/lib/roles";
import { num } from "@/lib/format";
import { useTr } from "@/lib/useLang";
import { dbErrorMessage } from "@/lib/dbError";
import { StatusLine, type StatusKind } from "@/components/ui/StatusLine";
import { LockKeyhole } from "lucide-react";
import PhoneAccessPanel from "@/components/dashboard/PhoneAccessPanel";

// =============================================================
// সদস্য ব্যবস্থাপনা — রোল প্রদান/পরিবর্তন (শুধু প্রতিষ্ঠাতা/সভাপতি)
// সব পরিবর্তন set_member_role / set_member_status RPC হয়ে যায় —
// ডেটাবেসে অডিট লগ জমা পড়ে, সেলফ-এসকেলেশন সম্ভব নয়।
// =============================================================

type MemberRow = {
  id: string;
  full_name: string | null;
  member_no: string | null;
  role: string | null;
  blood_group: string | null;
  is_active: boolean;
  org_id: string | null;
};

type OrganizationOption = { id: string; name: string; slug: string };

const ASSIGNABLE_ROLES: Role[] = [
  "member",
  "moderator",
  "cashier",
  "general_secretary",
  "president",
  "founder",
  "partner_org",
];

export default function MembersPage() {
  const { lang, t } = useTr();
  const supabase = createClient();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [allowed, setAllowed] = useState(false);
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [organizations, setOrganizations] = useState<OrganizationOption[]>([]);
  const [partnerAssignment, setPartnerAssignment] = useState<MemberRow | null>(null);
  const [selectedOrgId, setSelectedOrgId] = useState("");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [status, setStatus] = useState<{ kind: StatusKind; text: string } | null>(null);

  const load = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    const ok = roleHas(profile?.role, "members.manage");
    setAllowed(ok);
    if (!ok) {
      setLoading(false);
      return;
    }
    // `organizations` টেবিল সরাসরি পড়া হয় না — নিরাপদ RPC শুধু সক্রিয়
    // সহযোগী সংগঠনের অনুমোদিত কলাম দেয়।
    const [{ data }, { data: orgs }] = await Promise.all([
      supabase
        .from("profiles")
        .select("id, full_name, member_no, role, blood_group, is_active, org_id")
        .order("full_name", { ascending: true }),
      supabase.rpc("get_partner_org_picker"),
    ]);
    setMembers((data ?? []) as MemberRow[]);
    setOrganizations((orgs ?? []) as OrganizationOption[]);
    setLoading(false);
  }, [supabase, router]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) =>
        (m.full_name ?? "").toLowerCase().includes(q) ||
        (m.member_no ?? "").toLowerCase().includes(q),
    );
  }, [members, search]);

  const changeRole = async (m: MemberRow, newRole: string) => {
    if (!m.id || busyId) return;
    if (newRole === "partner_org") {
      setPartnerAssignment(m);
      setSelectedOrgId(m.org_id ?? organizations[0]?.id ?? "");
      return;
    }
    setBusyId(m.id);
    setStatus(null);
    const { error } = await supabase.rpc("set_member_role", {
      p_target: m.id,
      p_new_role: newRole,
    });
    setBusyId(null);
    if (error) setStatus({ kind: "error", text: dbErrorMessage(error, lang) });
    else {
      setStatus({
        kind: "ok",
        text: `${t("রোল পরিবর্তন হয়েছে")} — ${m.full_name ?? ""} → ${roleLabelBn(newRole)}`,
      });
      await load();
    }
  };

  const assignPartnerRole = async () => {
    if (!partnerAssignment || !selectedOrgId || busyId) return;
    setBusyId(partnerAssignment.id);
    setStatus(null);
    const { error } = await supabase.rpc("set_member_role_scoped", {
      p_target: partnerAssignment.id,
      p_new_role: "partner_org",
      p_org_id: selectedOrgId,
    });
    setBusyId(null);
    if (error) setStatus({ kind: "error", text: dbErrorMessage(error, lang) });
    else {
      setStatus({
        kind: "ok",
        text: `${t("সহযোগী সংগঠনের ভূমিকা দেওয়া হয়েছে")} — ${partnerAssignment.full_name ?? ""}`,
      });
      setPartnerAssignment(null);
      await load();
    }
  };

  const toggleActive = async (m: MemberRow) => {
    if (busyId) return;
    setBusyId(m.id);
    setStatus(null);
    const { error } = await supabase.rpc("set_member_status", {
      p_target: m.id,
      p_is_active: !m.is_active,
    });
    setBusyId(null);
    if (error) setStatus({ kind: "error", text: dbErrorMessage(error, lang) });
    else {
      setStatus({
        kind: "info",
        text: `${m.full_name ?? ""} — ${!m.is_active ? t("সক্রিয়") : t("নিষ্ক্রিয়")}`,
      });
      await load();
    }
  };

  if (loading) {
    return <div className="card h-80 animate-pulse" />;
  }

  if (!allowed) {
    return (
      <div className="card p-10 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-surface-2 text-ink-3">
          <LockKeyhole className="h-5 w-5" strokeWidth={1.6} aria-hidden="true" />
        </span>
        <p className="mt-2 font-medium text-ink">{t("এই পাতায় প্রবেশাধিকার নেই")}</p>
        <p className="mt-1 text-sm text-ink-3">
          {t("সদস্য ব্যবস্থাপনা শুধু প্রতিষ্ঠাতা ও সভাপতিরা করতে পারেন।")}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-extrabold tracking-tight text-ink">
            <Users className="h-6 w-6 text-brand" />
            {t("সদস্য ব্যবস্থাপনা")}
          </h1>
          <p className="text-sm text-ink-2">
            {t("রোল দিন বা পরিবর্তন করুন — প্রতিটি পরিবর্তন অডিট লগে সংরক্ষিত হয়।")}
          </p>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" />
          <input
            className="input w-64 py-2 pl-9"
            placeholder={t("নাম বা সদস্য নং খুঁজুন…")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {status && (
        <StatusLine kind={status.kind}>{status.text}</StatusLine>
      )}

      <div className="card divide-y divide-line overflow-hidden dark:divide-white/10">
        {filtered.map((m) => (
          <div key={m.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 font-display text-sm font-bold text-white">
              {(m.full_name ?? "?").trim().charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">
                {m.full_name ?? t("সদস্য")}
                {!m.is_active && (
                  <span className="ml-2 rounded-full bg-surface-2 px-2 py-0.5 text-xs font-bold text-ink-3 dark:bg-surface">
                    {t("নিষ্ক্রিয়")}
                  </span>
                )}
              </p>
              <p className="text-xs text-ink-3">
                {m.member_no ?? "—"} · {m.blood_group ?? "—"}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-tint px-2.5 py-1 text-xs font-bold text-on-tint">
                <ShieldCheck className="h-3 w-3" />
                {t(roleLabelBn(m.role))}
              </span>
              <select
                className="input w-44 py-1.5 text-xs"
                value={m.role ?? "member"}
                disabled={busyId === m.id}
                onChange={(e) => changeRole(m, e.target.value)}
              >
                {ASSIGNABLE_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {t(roleLabelBn(r))}
                  </option>
                ))}
              </select>
              <button
                onClick={() => toggleActive(m)}
                disabled={busyId === m.id}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  m.is_active
                    ? "bg-surface-2 text-ink-2 hover:bg-blood-50 hover:text-blood dark:bg-surface"
                    : "bg-success-50 dark:bg-success-950 text-success dark:text-success-300 hover:bg-success-100"
                }`}
              >
                {m.is_active ? t("নিষ্ক্রিয় করুন") : t("সক্রিয় করুন")}
              </button>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <p className="p-10 text-center text-sm text-ink-3">{t("কেউ পাওয়া যায়নি")}</p>
        )}
      </div>

      {partnerAssignment && (
        <div
          className="fixed inset-0 z-sheet flex items-center justify-center bg-black/50 p-4"
          role="presentation"
        >
          <section
            className="card w-full max-w-md space-y-4 p-5 shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="partner-role-title"
          >
            <div>
              <h2 id="partner-role-title" className="font-display text-lg font-bold text-ink">
                {t("সহযোগী সংগঠন প্রতিনিধি নির্ধারণ")}
              </h2>
              <p className="mt-1 text-sm text-ink-2">{partnerAssignment.full_name}</p>
            </div>
            <label className="block">
              <span className="label">{t("সক্রিয় সহযোগী সংগঠন")}</span>
              <select
                className="input"
                value={selectedOrgId}
                onChange={(event) => setSelectedOrgId(event.target.value)}
              >
                <option value="">{t("সংগঠন বেছে নিন")}</option>
                {organizations.map((organization) => (
                  <option key={organization.id} value={organization.id}>
                    {organization.name}
                  </option>
                ))}
              </select>
            </label>
            {organizations.length === 0 && (
              <p className="text-sm text-amber-700">
                {t("আগে অন্তত একটি সক্রিয় সহযোগী সংগঠন তৈরি করুন।")}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                className="btn-outline"
                onClick={() => setPartnerAssignment(null)}
                disabled={busyId === partnerAssignment.id}
              >
                {t("বাতিল")}
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={assignPartnerRole}
                disabled={!selectedOrgId || busyId === partnerAssignment.id}
              >
                {busyId === partnerAssignment.id ? t("সংরক্ষণ হচ্ছে…") : t("প্রতিনিধি নির্ধারণ")}
              </button>
            </div>
          </section>
        </div>
      )}

      <PhoneAccessPanel />

      <p className="flex items-start gap-2 text-xs text-ink-3">
        <UserCog className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {t(
          "নোট: প্রতিষ্ঠাতা রোল শুধু প্রতিষ্ঠাতারাই পরিবর্তন করতে পারেন; কেউ নিজের রোল বদলাতে পারেন না। মোট ৪ জন প্রতিষ্ঠাতা থাকার কথা।",
        )}
      </p>
    </div>
  );
}
