"use client";

// =============================================================
// আমন্ত্রণ ব্যবস্থাপনা
//
// আগে নতুন সদস্য/প্রতিনিধি যোগ করার একমাত্র পথ ছিল "নিজে সাইনআপ
// করুন, তারপর প্রতিষ্ঠাতা হাতে-কলমে পদ দিন"। এখন: পদ, সংগঠন ও মেয়াদ
// ঠিক করে লিংক তৈরি → ব্যক্তি লিংকে ঢুকে নিজের অ্যাকাউন্টে সেটি গ্রহণ
// করেন। ইমেইল/ফোন অবশ্যই মিলতে হয়, তাই লিংক ফাঁস হলেও পদ পাওয়া যায় না।
// =============================================================

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  Copy,
  Check,
  Clock,
  Mail,
  Phone,
  Plus,
  ShieldOff,
  UserPlus,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useTr } from "@/lib/useLang";
import { dbErrorMessage } from "@/lib/dbError";
import { bnDate } from "@/lib/format";
import {
  canInviteRoles,
  invitationBlocker,
  isSeatRole,
  roleLabelBn,
  roleOptions as roleOptionsFor,
  seatStatuses,
  type SeatOccupant,
  type SeatStatus,
} from "@/lib/roles";
import { StatusLine, type StatusKind } from "@/components/ui/StatusLine";
import { useConfirm } from "@/components/ui/ConfirmDialog";

type Invitation = {
  id: string;
  token: string;
  email: string | null;
  phone: string | null;
  role: string;
  org_id: string | null;
  org_name: string | null;
  note: string | null;
  inviter: string | null;
  expires_at: string;
  accepted_at: string | null;
  revoked_at: string | null;
  created_at: string;
  state: "pending" | "accepted" | "revoked" | "expired";
};

type OrgOption = { id: string; name: string };

export default function InvitationsPage() {
  const { t: tx, lang } = useTr();
  const confirm = useConfirm();
  const supabase = createClient();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<string>("");
  const [rows, setRows] = useState<Invitation[]>([]);
  const [orgs, setOrgs] = useState<OrgOption[]>([]);
  const [people, setPeople] = useState<SeatOccupant[]>([]);
  const [status, setStatus] = useState<{ kind: StatusKind; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    role: "member",
    email: "",
    phone: "",
    org_id: "",
    note: "",
    days: "7",
  });

  const allowedRoles = useMemo(() => canInviteRoles(role), [role]);

  const load = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }
    const { data: me } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    setRole(me?.role ?? "");

    // পদ-সীমা কতটা ভরা তা `get_staff_permissions()` থেকেই পাওয়া যায় —
    // সেটি SECURITY DEFINER ও `members.manage`-এ সীমিত, তাই যিনি আমন্ত্রণ
    // পাঠাতে পারেন তিনিই এটি পড়তে পারেন। ব্যর্থ হলে পর্দা আগের মতোই চলবে,
    // শুধু আসন-সংখ্যা দেখাবে না।
    const [invitations, orgPicker, staff] = await Promise.all([
      supabase.rpc("get_invitations"),
      supabase.rpc("get_partner_org_picker"),
      supabase.rpc("get_staff_permissions"),
    ]);
    if (!staff.error) {
      setPeople((staff.data as SeatOccupant[] | null) ?? []);
    } else {
      // আসন-সংখ্যা না পেলে পর্দা আগের মতোই চলবে — কোনো পদ নিষ্ক্রিয় হবে না
      setPeople([]);
    }

    if (invitations.error) {
      setStatus({ kind: "error", text: dbErrorMessage(invitations.error, lang) });
    } else {
      setRows((invitations.data as Invitation[]) ?? []);
    }
    if (!orgPicker.error) setOrgs((orgPicker.data as OrgOption[]) ?? []);
    setLoading(false);
  }, [supabase, router, lang]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (allowedRoles.length > 0 && !allowedRoles.includes(form.role)) {
      setForm((f) => ({ ...f, role: allowedRoles[0] }));
    }
  }, [allowedRoles, form.role]);

  const inviteUrl = (token: string) => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    return `${origin}/invite/${token}`;
  };

  const copy = async (token: string) => {
    try {
      await navigator.clipboard.writeText(inviteUrl(token));
      setCopied(token);
      window.setTimeout(() => setCopied(null), 2000);
    } catch {
      setStatus({
        kind: "error",
        text: tx("লিংক কপি করা যায়নি — ম্যানুয়ালি নির্বাচন করে কপি করুন।"),
      });
    }
  };

  // নিয়মগুলো `lib/roles.ts`-এ — পর্দার JSX-এ থাকলে পরীক্ষা করা যায় না
  const seats = seatStatuses(people);
  const seatOf = (role: string): SeatStatus | undefined =>
    isSeatRole(role) ? seats.find((s) => s.role === role) : undefined;

  const options = roleOptionsFor(allowedRoles, people, lang);

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    if (invitationBlocker(form.role, people) === "seat_full") {
      // ডেটাবেসও প্রত্যাখ্যান করবে, কিন্তু আগেই বলা ভালো
      setStatus({
        kind: "error",
        text: tx("এই পদে সব আসন পূর্ণ — বর্তমানে আমন্ত্রণ পাঠানো যাবে না।"),
      });
      return;
    }
    const email = form.email.trim();
    const phone = form.phone.trim();
    if (!email && !phone) {
      setStatus({ kind: "error", text: tx("ইমেইল অথবা ফোন নম্বর — অন্তত একটি দিন।") });
      return;
    }
    if (form.role === "partner_org" && !form.org_id) {
      setStatus({ kind: "error", text: tx("সহযোগী সংগঠন নির্বাচন করুন।") });
      return;
    }

    setBusy(true);
    setStatus(null);
    const { error } = await supabase.rpc("create_invitation", {
      p_role: form.role,
      p_email: email || null,
      p_phone: phone || null,
      p_org_id: form.role === "partner_org" ? form.org_id : null,
      p_note: form.note.trim() || null,
      p_days: Number(form.days) || 7,
    });
    setBusy(false);
    if (error) {
      setStatus({ kind: "error", text: dbErrorMessage(error, lang) });
      return;
    }
    setStatus({ kind: "ok", text: tx("আমন্ত্রণ তৈরি হয়েছে — লিংকটি কপি করে পাঠান।") });
    setForm({ role: allowedRoles[0] ?? "member", email: "", phone: "", org_id: "", note: "", days: "7" });
    await load();
  };

  const revoke = async (row: Invitation) => {
    const ok = await confirm({
      title: tx("আমন্ত্রণ বাতিল করবেন?"),
      description: tx("লিংকটি আর কাজ করবে না। পরে নতুন আমন্ত্রণ পাঠানো যাবে।"),
      confirmLabel: tx("বাতিল করুন"),
      tone: "danger",
    });
    if (!ok) return;
    setBusy(true);
    const { error } = await supabase.rpc("revoke_invitation", { p_invitation_id: row.id });
    setBusy(false);
    if (error) {
      setStatus({ kind: "error", text: dbErrorMessage(error, lang) });
      return;
    }
    setStatus({ kind: "ok", text: tx("আমন্ত্রণ বাতিল হয়েছে।") });
    await load();
  };

  if (allowedRoles.length === 0) {
    return (
      <div className="card p-10 text-center">
        <ShieldOff className="mx-auto h-5 w-5 text-ink-3" aria-hidden="true" />
        <p className="mt-2 font-medium text-ink">{tx("এই পাতায় প্রবেশাধিকার নেই")}</p>
        <p className="mt-1 text-sm text-ink-3">
          {tx("আমন্ত্রণ পাঠাতে পারেন প্রতিষ্ঠাতা, সভাপতি ও সাধারণ সম্পাদক।")}
        </p>
      </div>
    );
  }

  const pending = rows.filter((r) => r.state === "pending");

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-extrabold tracking-tight text-ink">
            <UserPlus className="h-6 w-6 text-brand" aria-hidden="true" />
            {tx("আমন্ত্রণ")}
          </h1>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-ink-2">
            {tx(
              "পদ, সংগঠন ও মেয়াদ ঠিক করে লিংক তৈরি করুন। আমন্ত্রিত ব্যক্তি লিংকে ঢুকে নিজের অ্যাকাউন্টে সেটি গ্রহণ করবেন — ইমেইল বা ফোন মিলতে হবে।",
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="btn-primary btn-sm min-h-11"
        >
          {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showForm ? tx("বন্ধ করুন") : tx("নতুন আমন্ত্রণ")}
        </button>
      </header>

      {status && <StatusLine kind={status.kind}>{status.text}</StatusLine>}

      {showForm && (
        <form onSubmit={create} className="card space-y-3 p-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="inv-role" className="label">
                {tx("পদ")} <span className="text-blood">*</span>
              </label>
              <select
                id="inv-role"
                className="input min-h-11"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
              >
                {options.map(({ role: r, full, suffix }) => (
                  <option key={r} value={r} disabled={full}>
                    {tx(roleLabelBn(r))}
                    {suffix}
                  </option>
                ))}
              </select>
            </div>

            {form.role === "partner_org" && (
              <div>
                <label htmlFor="inv-org" className="label">
                  {tx("সহযোগী সংগঠন")} <span className="text-blood">*</span>
                </label>
                <select
                  id="inv-org"
                  className="input min-h-11"
                  value={form.org_id}
                  onChange={(e) => setForm({ ...form, org_id: e.target.value })}
                >
                  <option value="">{tx("নির্বাচন করুন")}</option>
                  {orgs.map((org) => (
                    <option key={org.id} value={org.id}>
                      {org.name}
                    </option>
                  ))}
                </select>
                {orgs.length === 0 && (
                  <p className="mt-1 text-[11px] text-blood">
                    {tx("আগে অ্যাডমিন প্যানেল থেকে একটি সহযোগী সংগঠন তৈরি করুন।")}
                  </p>
                )}
              </div>
            )}

            <div>
              <label htmlFor="inv-email" className="label">
                {tx("ইমেইল")}
              </label>
              <input
                id="inv-email"
                type="email"
                className="input min-h-11"
                autoComplete="off"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>

            <div>
              <label htmlFor="inv-phone" className="label">
                {tx("ফোন (বাংলাদেশ)")}
              </label>
              <input
                id="inv-phone"
                className="input min-h-11"
                inputMode="tel"
                placeholder="01XXXXXXXXX"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>

            <div>
              <label htmlFor="inv-days" className="label">
                {tx("মেয়াদ (দিন)")}
              </label>
              <select
                id="inv-days"
                className="input min-h-11"
                value={form.days}
                onChange={(e) => setForm({ ...form, days: e.target.value })}
              >
                {["3", "7", "14", "30"].map((d) => (
                  <option key={d} value={d}>
                    {d} {tx("দিন")}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2 lg:col-span-1">
              <label htmlFor="inv-note" className="label">
                {tx("নোট (ঐচ্ছিক)")}
              </label>
              <input
                id="inv-note"
                className="input min-h-11"
                maxLength={200}
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
              />
            </div>
          </div>

          <p className="text-xs leading-relaxed text-ink-3">
            {tx(
              "ইমেইল দিলে ওই ইমেইল দিয়েই লগইন করতে হবে; ফোন দিলে ওই নম্বরই প্রোফাইলে থাকতে হবে। দুটোই দিলে দুইটির যেকোনো একটি মিললেই হবে না — ইমেইলকে অগ্রাধিকার দেওয়া হয়।",
            )}
          </p>

          <button type="submit" disabled={busy} className="btn-primary min-h-11">
            {busy ? tx("তৈরি হচ্ছে…") : tx("আমন্ত্রণ লিংক তৈরি করুন")}
          </button>
        </form>
      )}

      {loading ? (
        <div className="card h-48 animate-pulse" />
      ) : rows.length === 0 ? (
        <div className="card p-10 text-center">
          <UserPlus className="mx-auto h-6 w-6 text-ink-3" aria-hidden="true" />
          <p className="mt-3 font-medium text-ink">{tx("এখনো কোনো আমন্ত্রণ নেই।")}</p>
          <p className="mt-1 text-sm text-ink-3">
            {tx("নতুন সদস্য বা সহযোগী প্রতিনিধি যোগ করতে উপরের বোতাম ব্যবহার করুন।")}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {pending.length > 0 && (
            <p className="text-xs font-semibold text-ink-3">
              {tx("অপেক্ষমাণ")}: {pending.length}
            </p>
          )}
          <div className="card divide-y divide-line overflow-hidden dark:divide-white/10">
            {rows.map((row) => {
              const stateStyles: Record<Invitation["state"], string> = {
                pending: "bg-warning-50 text-warning-700 dark:bg-warning-500/15 dark:text-warning-300",
                accepted: "bg-success-50 text-success dark:bg-success-950 dark:text-success-300",
                revoked: "bg-blood-50 text-blood dark:bg-blood-950 dark:text-blood-300",
                expired: "bg-surface-2 text-ink-3",
              };
              const stateLabel: Record<Invitation["state"], string> = {
                pending: tx("অপেক্ষমাণ"),
                accepted: tx("গৃহীত"),
                revoked: tx("বাতিল"),
                expired: tx("মেয়াদোত্তীর্ণ"),
              };
              return (
                <div key={row.id} className="flex flex-wrap items-start gap-3 px-4 py-3">
                  <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-tint font-display text-sm font-bold text-on-tint">
                    {row.role === "partner_org" ? (
                      <Building2 className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      (row.email ?? row.phone ?? "?").charAt(0).toUpperCase()
                    )}
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
                      {tx(roleLabelBn(row.role))}
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${stateStyles[row.state]}`}>
                        {stateLabel[row.state]}
                      </span>
                    </p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-ink-3">
                      {row.email && (
                        <span className="inline-flex items-center gap-1">
                          <Mail className="h-3 w-3" aria-hidden="true" />
                          {row.email}
                        </span>
                      )}
                      {row.phone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="h-3 w-3" aria-hidden="true" />
                          {row.phone}
                        </span>
                      )}
                      {row.org_name && <span>{row.org_name}</span>}
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {bnDate(new Date(row.expires_at), lang)}
                      </span>
                    </p>
                    {row.inviter && (
                      <p className="mt-0.5 text-[11px] text-ink-3">
                        {tx("পাঠিয়েছেন")}: {row.inviter}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {row.state === "pending" && (
                      <>
                        <button
                          type="button"
                          onClick={() => void copy(row.token)}
                          className="btn-outline btn-sm min-h-11"
                        >
                          {copied === row.token ? (
                            <>
                              <Check className="h-4 w-4 text-success" aria-hidden="true" />
                              {tx("কপি হয়েছে")}
                            </>
                          ) : (
                            <>
                              <Copy className="h-4 w-4" aria-hidden="true" />
                              {tx("লিংক কপি")}
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => void revoke(row)}
                          disabled={busy}
                          className="btn-ghost btn-sm min-h-11 text-blood"
                        >
                          {tx("বাতিল")}
                        </button>
                      </>
                    )}
                    {row.state === "accepted" && (
                      <Link href="/dashboard/members" className="btn-ghost btn-sm min-h-11">
                        {tx("সদস্য তালিকা")}
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <p className="text-xs leading-relaxed text-ink-3">
        {tx(
          "নিরাপত্তা: আমন্ত্রণ লিংক একবারই ব্যবহার করা যায় এবং মেয়াদ শেষে নিষ্ক্রিয় হয়। প্রতিষ্ঠাতা-পদ কখনো আমন্ত্রণে দেওয়া যায় না — তা আলাদা হস্তান্তর প্রক্রিয়ায় হয়।",
        )}
      </p>
    </div>
  );
}
