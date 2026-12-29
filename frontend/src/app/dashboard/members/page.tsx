"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, ShieldCheck, UserCog, Users } from "lucide-react";
import { defaultPermissions, roleHas, roleLabelBn, type Role } from "@/lib/roles";
import { num } from "@/lib/format";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { useTr } from "@/lib/useLang";
import { dbErrorMessage } from "@/lib/dbError";
import { StatusLine, type StatusKind } from "@/components/ui/StatusLine";
import { Card, CardBody } from "@/components/ui/Card";
import SearchField from "@/components/ui/SearchField";
import { LockKeyhole } from "lucide-react";
import PermissionCenter from "@/components/dashboard/PermissionCenter";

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
  const confirmAction = useConfirm();
  // Supabase ক্লায়েন্ট চাহিদা-অনুযায়ী লোড হয় — প্রথম স্ক্রিন আগে দেখা যায়।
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
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [organizations, setOrganizations] = useState<OrganizationOption[]>([]);
  const [partnerAssignment, setPartnerAssignment] = useState<MemberRow | null>(null);
  const [selectedOrgId, setSelectedOrgId] = useState("");
  const [missingOnly, setMissingOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [status, setStatus] = useState<{ kind: StatusKind; text: string } | null>(null);

  const load = useCallback(async () => {
    const supabase = await getClient();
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
  }, [getClient, router]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const candidates = missingOnly ? members.filter(m => !m.member_no?.trim()) : members;
    if (!q) return candidates;
    return candidates.filter(
      (m) =>
        (m.full_name ?? "").toLowerCase().includes(q) ||
        (m.member_no ?? "").toLowerCase().includes(q),
    );
  }, [members, search, missingOnly]);

  const issueNumber = async (member: MemberRow) => {
    if (busyId || !member.is_active || member.member_no?.trim()) return;
    if (!await confirmAction({title: lang === "en" ? "Confirm membership before assigning a number" : "সদস্যপদ যাচাই করে নম্বর বরাদ্দ করুন",
      description: member.full_name, confirmLabel: lang === "en" ? "Assign number" : "নম্বর দিন"})) return;
    setBusyId(member.id);
    try {
      const supabase = await getClient();
      const {error, data} = await supabase.rpc("issue_member_number", {p_target: member.id});
      if (error) return setStatus({kind:"error",text:dbErrorMessage(error,lang)});
      setStatus({kind:"ok",text:`${lang === "en" ? "Member number" : "সদস্য নম্বর"}: ${data}`});
      await load();
    } finally { setBusyId(null); }
  };

  const changeRole = async (m: MemberRow, newRole: string) => {
    if (!m.id || busyId) return;
    if (newRole === "partner_org") {
      setPartnerAssignment(m);
      setSelectedOrgId(m.org_id ?? "");
      return;
    }
    if (!await confirmAction({
      title: lang === "en" ? "Change member role?" : "সদস্যের রোল পরিবর্তন করবেন?",
      description: `${m.full_name ?? m.member_no ?? ""}: ${t(roleLabelBn(m.role))} → ${t(roleLabelBn(newRole))}`,
      confirmLabel: lang === "en" ? "Change role" : "রোল পরিবর্তন করুন",
    })) return;
    setBusyId(m.id);
    setStatus(null);
    const supabase = await getClient();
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
    const org = organizations.find(o => o.id === selectedOrgId);
    if (!org || !await confirmAction({
      title: lang === "en" ? "Assign partner access?" : "সহযোগী সংগঠনের অনুমতি দেবেন?",
      description: `${partnerAssignment.full_name ?? ""} → ${org.name}`,
      confirmLabel: lang === "en" ? "Assign" : "অনুমতি দিন",
    })) return;
    setBusyId(partnerAssignment.id);
    setStatus(null);
    const supabase = await getClient();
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
    if (!await confirmAction({
      title: m.is_active ? (lang === "en" ? "Deactivate member?" : "সদস্য নিষ্ক্রিয় করবেন?") : (lang === "en" ? "Activate member?" : "সদস্য সক্রিয় করবেন?"),
      description: m.full_name ?? m.member_no,
      tone: m.is_active ? "danger" : "default",
      confirmLabel: lang === "en" ? "Confirm" : "নিশ্চিত করুন",
    })) return;
    setBusyId(m.id);
    setStatus(null);
    const supabase = await getClient();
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
      <Card className="p-10 text-center">
        <CardBody>
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-surface-2 text-ink-3">
          <LockKeyhole className="h-5 w-5" strokeWidth={1.6} aria-hidden="true" />
        </span>
        <p className="mt-2 font-medium text-ink">{t("এই পাতায় প্রবেশাধিকার নেই")}</p>
        <p className="mt-1 text-sm text-ink-3">
          {t("সদস্য ব্যবস্থাপনা শুধু প্রতিষ্ঠাতা ও সভাপতিরা করতে পারেন।")}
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
            <Users className="h-6 w-6 text-brand" />
            {t("সদস্য ব্যবস্থাপনা")}
          </h1>
          <p className="text-sm text-ink-2">
            {t("রোল দিন বা পরিবর্তন করুন — প্রতিটি পরিবর্তন অডিট লগে সংরক্ষিত হয়।")}
          </p>
        </div>
        <SearchField
          ariaLabel={t("নাম বা সদস্য নং খুঁজুন…")}
          placeholder={t("নাম বা সদস্য নং খুঁজুন…")}
          value={search}
          onChange={(value) => setSearch(value)}
          className="w-full sm:w-64"
        />
      </div>

      <details>
        <Card className="p-4">
        <summary className="cursor-pointer font-semibold">{lang === "en" ? "Role permissions (defaults only)" : "রোল অনুযায়ী মূল অনুমতি"}</summary>
        <p className="mt-2 text-sm text-ink-2">{lang === "en" ? "Individual grants and organization scope can differ." : "ব্যক্তিগত অনুমতি ও সংগঠন অনুযায়ী কার্যকর ক্ষমতা ভিন্ন হতে পারে।"}</p>
        {ASSIGNABLE_ROLES.map(role => <div key={role} className="mt-3 border-t border-line pt-2 text-sm">
          <strong>{t(roleLabelBn(role))}</strong>
          <p className="break-words text-ink-2">{defaultPermissions(role).join(" · ") || "—"}</p>
        </div>)}
        </Card>
      </details>
      <label className="flex min-h-11 items-center gap-2 text-sm">
        <input type="checkbox" checked={missingOnly} onChange={e => setMissingOnly(e.target.checked)} />
        {lang === "en" ? "Missing member number" : "সদস্য নম্বর নেই"} ({members.filter(m => !m.member_no?.trim()).length})
      </label>
      {status && (
        <StatusLine kind={status.kind}>{status.text}</StatusLine>
      )}

      <Card className="divide-y divide-line overflow-hidden dark:divide-white/10">
      <CardBody className="p-0">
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
                {m.member_no || (lang === "en" ? "No member number" : "সদস্য নম্বর নেই")} · {m.blood_group ?? "—"}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {process.env.NEXT_PUBLIC_MEMBER_NUMBER_RPC === "true" && m.is_active && !m.member_no?.trim() && <button type="button" className="btn-outline btn-sm" disabled={!!busyId} onClick={() => issueNumber(m)}>{lang === "en" ? "Assign number" : "নম্বর দিন"}</button>}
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
        </CardBody>
      </Card>

      {partnerAssignment && (
        <div
          className="fixed inset-0 z-sheet flex items-center justify-center bg-black/50 p-4"
          role="presentation"
        >
          <Card
            as="section"
            className="w-full max-w-md space-y-4 p-5 shadow-2xl"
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
          </Card>
        </div>
      )}

      <PermissionCenter members={members} />

      <p className="flex items-start gap-2 text-xs text-ink-3">
        <UserCog className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {t(
          "নোট: প্রতিষ্ঠাতা রোল শুধু প্রতিষ্ঠাতারাই পরিবর্তন করতে পারেন; কেউ নিজের রোল বদলাতে পারেন না। মোট ৪ জন প্রতিষ্ঠাতা থাকার কথা।",
        )}
      </p>
    </div>
  );
}
