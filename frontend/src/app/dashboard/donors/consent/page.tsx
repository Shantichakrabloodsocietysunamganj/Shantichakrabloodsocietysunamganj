"use client";

// =============================================================
// দাতা সম্মতি ও নম্বর-দেখার রিপোর্ট
//
// দুটি ট্যাব:
//  ১) প্রকাশ্য তালিকা — কারা সম্মতি দিয়েছেন/দেননি, bulk সম্মতি campaign
//  ২) নম্বর-দেখার রিপোর্ট — কে কোন দাতার নম্বর কখন দেখলেন (অডিট)
//
// সম্মতি চালু করার দুটি আলাদা পথ, ইচ্ছাকৃতভাবে:
//   • দাতা নিজে দেবেন → `set_donor_public_consent`
//   • আমাদের টিম ফোনে/হোয়াটসঅ্যাপে সম্মতি নিয়ে রেকর্ড করবে →
//     `apply_offline_consent_campaign` (শুধু প্রতিষ্ঠাতা/সভাপতি, নোট বাধ্যতামূলক)
// =============================================================

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  Eye,
  EyeOff,
  LockKeyhole,
  Phone,
  Search,
  ShieldCheck,
  UserCheck,
  X,
} from "lucide-react";
import { isPartnerRole, isStaffRole, roleHas } from "@/lib/roles";
import { BLOOD_GROUPS } from "@/data/constants";
import { useTr } from "@/lib/useLang";
import { Card } from "@/components/ui/Card";
import { num } from "@/lib/format";
import { bnDate } from "@/lib/format";
import { dbErrorMessage } from "@/lib/dbError";
import { StatusLine, type StatusKind } from "@/components/ui/StatusLine";
import { usePrompt } from "@/components/ui/ConfirmDialog";

type ConsentRow = {
  id: string;
  full_name: string;
  blood_group: string;
  upazila: string;
  public_visible: boolean;
  public_consent_source: string | null;
  public_consent_at: string | null;
  is_available: boolean;
};

type ContactEvent = {
  event_at: string;
  donor_name: string | null;
  donor_group: string | null;
  channel: string | null;
  accessed_name: string | null;
  accessed_role: string | null;
};

const PAGE = 200;

export default function DonorConsentPage() {
  const { t, lang } = useTr();
  const askNote = usePrompt();
  // Supabase ক্লায়েন্ট চাহিদা-অনুযায়ী লোড হয় — পাতা আগে দেখা যায়।
  const getClient = useMemo(
    () => async () => {
      const { createClient } = await import("@/lib/supabase/client");
      return createClient();
    },
    [],
  );
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState("");
  const [tab, setTab] = useState<"visibility" | "audit">("visibility");
  const [rows, setRows] = useState<ConsentRow[]>([]);
  const [events, setEvents] = useState<ContactEvent[]>([]);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [eventsError, setEventsError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");
  const [groupFilter, setGroupFilter] = useState("");
  const [onlyMissing, setOnlyMissing] = useState(true);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ kind: StatusKind; text: string } | null>(null);

  // ডেটাবেসের সাথে মিলিয়ে গার্ড:
  //   • সম্মতি বদলানো (`set_donor_public_consent_bulk` → set_donor_public_consent)
  //     চায় `donors.manage` — অর্থাৎ স্টাফ-স্তর, তবে সহযোগী সংগঠন নয়।
  //   • "কে কখন নম্বর দেখল" রিপোর্ট (`get_donor_contact_events`) চায়
  //     admin-tier অথবা `donor.contact.read`।
  // আগে write-গার্ড ছিল admin/general_secretary, যা মডারেটরকেও ঠেকাত
  // যদিও ডেটাবেস তাঁকে অনুমতি দেয়; আর audit-গার্ডে finance জড়ানো ছিল।
  const staff = isStaffRole(role);
  const partner = isPartnerRole(role);
  const canManageConsent = roleHas(role, "donors.manage") && !partner;
  const canRecordOffline = roleHas(role, "site.identity.manage");
  const canSeeAudit = roleHas(role, "donor.contact.read");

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
    setRole(profile?.role ?? "member");

    if (isPartnerRole(profile?.role)) {
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from("donors")
      .select(
        "id, full_name, blood_group, upazila, public_visible, public_consent_source, public_consent_at, is_available",
      )
      .is("org_id", null)
      .is("deleted_at", null)
      .order("full_name", { ascending: true })
      .limit(PAGE);

    if (error) {
      setStatus({ kind: "error", text: dbErrorMessage(error, lang) });
    } else {
      setRows((data as ConsentRow[]) ?? []);
    }
    setLoading(false);
  }, [getClient, router, lang]);

  useEffect(() => {
    void load();
  }, [load]);

  const loadEvents = useCallback(async () => {
    setEventsLoading(true);
    setEventsError(null);
    const supabase = await getClient();
    const { data, error } = await supabase.rpc("get_donor_contact_events", {
      p_limit: 100,
      p_offset: 0,
    });
    setEventsLoading(false);
    if (error) {
      setEventsError(dbErrorMessage(error, lang));
      return;
    }
    setEvents((data as ContactEvent[]) ?? []);
  }, [getClient, lang]);

  useEffect(() => {
    if (tab === "audit" && canSeeAudit) void loadEvents();
  }, [tab, canSeeAudit, loadEvents]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (groupFilter && row.blood_group !== groupFilter) return false;
      if (onlyMissing && row.public_visible) return false;
      if (!q) return true;
      return (
        row.full_name.toLowerCase().includes(q) ||
        (row.upazila ?? "").toLowerCase().includes(q)
      );
    });
  }, [rows, search, groupFilter, onlyMissing]);

  const publicCount = rows.filter((r) => r.public_visible).length;
  const missingCount = rows.length - publicCount;

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAllFiltered = () => {
    setSelected(new Set(filtered.map((r) => r.id)));
  };

  const clearSelection = () => setSelected(new Set());

  const applyOffline = async () => {
    if (busy) return;
    const ids = filtered.filter(row => selected.has(row.id)).map(row => row.id);
    if (ids.length === 0) {
      setStatus({ kind: "info", text: t("আগে অন্তত একজন দাতা নির্বাচন করুন।") });
      return;
    }
    const note = await askNote({
      title: t("অফলাইন সম্মতি রেকর্ড করুন"),
      description: t(
        "ফোন/হোয়াটসঅ্যাপে সম্মতি নেওয়ার প্রমাণ লিখুন — কে, কখন, কীভাবে নিয়েছেন। এটি অডিট লগে সংরক্ষিত হবে।",
      ),
      prompt: {
        label: t("সম্মতির প্রমাণ / নোট"),
        placeholder: t("যেমন: ১০ ডিসেম্বর ফোনে সম্মতি নেওয়া হয়েছে — সাকিব"),
        minLength: 10,
        maxLength: 300,
        multiline: true,
      },
      confirmLabel: t("রেকর্ড করুন"),
    });
    if (!note) {
      setStatus({
        kind: "info",
        text: t("নোট ছাড়া অফলাইন সম্মতি রেকর্ড করা যায় না — কিছুই সংরক্ষণ করা হয়নি।"),
      });
      return;
    }

    setBusy(true);
    setStatus(null);
    const supabase = await getClient();
    const { data, error } = await supabase.rpc("apply_offline_consent_campaign", {
      p_donor_ids: ids,
      p_note: note,
    });
    setBusy(false);
    if (error) {
      setStatus({ kind: "error", text: dbErrorMessage(error, lang) });
      return;
    }
    const changed = Number(data) || 0;
    setStatus({
      kind: "ok",
      text: `${num(changed, lang)} ${t("জন দাতার সম্মতি রেকর্ড হয়েছে।")}`,
    });
    clearSelection();
    await load();
  };

  const revoke = async () => {
    if (busy) return;
    const ids = filtered.filter(row => selected.has(row.id)).map(row => row.id);
    if (ids.length === 0) {
      setStatus({ kind: "info", text: t("আগে অন্তত একজন দাতা নির্বাচন করুন।") });
      return;
    }
    const reason = await askNote({
      title: t("প্রকাশ্য তালিকা থেকে সরাবেন?"),
      description: t("কারণ লিখুন — অডিট লগে থেকে যাবে।"),
      prompt: { label: t("কারণ"), maxLength: 200 },
      confirmLabel: t("সরিয়ে ফেলুন"),
    });
    if (reason === null) {
      setStatus({ kind: "info", text: t("বাতিল হয়েছে — কোনো সম্মতি প্রত্যাহার করা হয়নি।") });
      return;
    }

    setBusy(true);
    const supabase = await getClient();
    const { data, error } = await supabase.rpc("revoke_public_consent_bulk", {
      p_donor_ids: ids,
      p_reason: reason || null,
    });
    setBusy(false);
    if (error) {
      setStatus({ kind: "error", text: dbErrorMessage(error, lang) });
      return;
    }
    setStatus({
      kind: "ok",
      text: `${num(Number(data) || 0, lang)} ${t("জন দাতার সম্মতি প্রত্যাহার হয়েছে।")}`,
    });
    clearSelection();
    await load();
  };

  if (loading) return <div className="card h-80 animate-pulse" />;

  if (partner) {
    return (
      <Card className="p-10 text-center">
        <LockKeyhole className="mx-auto h-5 w-5 text-ink-3" aria-hidden="true" />
        <p className="mt-2 font-medium text-ink">{t("এই পাতায় প্রবেশাধিকার নেই")}</p>
        <p className="mt-1 text-sm text-ink-3">
          {t("সম্মতি ও অডিট রিপোর্ট শুধু আমাদের সংগঠনের পদাধিকারীরা দেখতে পারেন।")}
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="flex items-center gap-2 font-display text-2xl font-extrabold tracking-tight text-ink">
          <ShieldCheck className="h-6 w-6 text-brand" aria-hidden="true" />
          {t("সম্মতি ও গোপনীয়তা")}
        </h1>
        <p className="mt-1 text-sm text-ink-2">
          {t(
            "প্রকাশ্য দাতা তালিকা শুধু সম্মতিদাতাদের দেখায়। এখানে কে সম্মতি দিয়েছেন, কে দেননি এবং কে কোন নম্বর দেখলেন — সব পরিচালনা করুন।",
          )}
        </p>
      </div>

      {/* সংক্ষিপ্ত পরিসংখ্যান */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-xs font-semibold text-ink-3">{t("মোট দাতা")}</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-ink">
            {num(rows.length, lang)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold text-ink-3">{t("প্রকাশ্য তালিকায়")}</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-success">
            {num(publicCount, lang)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold text-ink-3">{t("সম্মতি বাকি")}</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-blood">
            {num(missingCount, lang)}
          </p>
        </Card>
      </div>

      {/* ট্যাব */}
      <div className="flex gap-1 rounded-xl bg-surface-2 p-1" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "visibility"}
          onClick={() => setTab("visibility")}
          className={`min-h-11 flex-1 rounded-lg px-3 text-sm font-bold ${
            tab === "visibility" ? "bg-surface text-ink shadow-xs" : "text-ink-2"
          }`}
        >
          <Eye className="mr-1 inline h-4 w-4" aria-hidden="true" />
          {t("প্রকাশ্য তালিকা")}
        </button>
        {canSeeAudit && (
          <button
            type="button"
            role="tab"
            aria-selected={tab === "audit"}
            onClick={() => setTab("audit")}
            className={`min-h-11 flex-1 rounded-lg px-3 text-sm font-bold ${
              tab === "audit" ? "bg-surface text-ink shadow-xs" : "text-ink-2"
            }`}
          >
            <Phone className="mr-1 inline h-4 w-4" aria-hidden="true" />
            {t("নম্বর-দেখার রিপোর্ট")}
          </button>
        )}
      </div>

      {status && <StatusLine kind={status.kind}>{status.text}</StatusLine>}

      {tab === "visibility" && (
        <>
          {!canManageConsent && (
            <StatusLine kind="info">
              {t(
                "আপনি তালিকা দেখতে পারবেন, কিন্তু সম্মতি চালু/বন্ধ করতে পারবেন না — সেই অনুমতি প্রতিষ্ঠাতা, সভাপতি ও সাধারণ সম্পাদকের।",
              )}
            </StatusLine>
          )}

          <div className="card flex flex-wrap items-center gap-2 p-3">
            <div className="relative min-w-[12rem] flex-1">
              <Search
                className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3"
                aria-hidden="true"
              />
              <input
                aria-label={t("নাম বা উপজেলা খুঁজুন")}
                className="input min-h-11 pl-9"
                placeholder={t("নাম বা উপজেলা খুঁজুন…")}
                value={search}
                onChange={(e) => { clearSelection(); setSearch(e.target.value); }}
              />
            </div>
            <select
              aria-label={t("রক্তের গ্রুপ")}
              className="input min-h-11 w-32"
              value={groupFilter}
              onChange={(e) => { clearSelection(); setGroupFilter(e.target.value); }}
            >
              <option value="">{t("সব গ্রুপ")}</option>
              {BLOOD_GROUPS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
            <label className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-line px-3 text-sm text-ink-2">
              <input
                type="checkbox"
                className="h-4 w-4"
                checked={onlyMissing}
                onChange={(e) => { clearSelection(); setOnlyMissing(e.target.checked); }}
              />
              {t("শুধু সম্মতি বাকি")}
            </label>
          </div>

          {canManageConsent && (
            <div className="card flex flex-wrap items-center gap-2 p-3">
              <button
                type="button"
                onClick={selectAllFiltered}
                className="btn-outline btn-sm min-h-11"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                {t("দৃশ্যমান সবাইকে নির্বাচন")}
              </button>
              <button
                type="button"
                onClick={clearSelection}
                className="btn-ghost btn-sm min-h-11"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                {t("নির্বাচন বাতিল")}
              </button>
              <span className="text-xs text-ink-3">
                {num(selected.size, lang)} {t("জন নির্বাচিত")}
              </span>
              <div className="ml-auto flex flex-wrap gap-2">
                {canRecordOffline && (
                  <button
                    type="button"
                    onClick={applyOffline}
                    disabled={busy || selected.size === 0}
                    className="btn-primary btn-sm min-h-11"
                  >
                    <UserCheck className="h-4 w-4" aria-hidden="true" />
                    {t("অফলাইন সম্মতি রেকর্ড")}
                  </button>
                )}
                <button
                  type="button"
                  onClick={revoke}
                  disabled={busy || selected.size === 0}
                  className="btn-outline btn-sm min-h-11 text-blood"
                >
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                  {t("তালিকা থেকে সরান")}
                </button>
              </div>
            </div>
          )}

          {canRecordOffline && (
            <p className="flex items-start gap-2 text-xs leading-relaxed text-ink-3">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" aria-hidden="true" />
              {t(
                "অফলাইন সম্মতি কেবল তখনই রেকর্ড করুন যখন দাতা সত্যিই সম্মতি দিয়েছেন — প্রতিটি রেকর্ডের উৎস ও প্রমাণ অডিটে সংরক্ষিত থাকে। দাতা নিজে চাইলে যেকোনো সময় বন্ধ করতে পারেন।",
              )}
            </p>
          )}

          <Card className="divide-y divide-line overflow-hidden dark:divide-white/10">
            {filtered.length === 0 ? (
              <p className="p-8 text-center text-sm text-ink-2">
                {t("কোনো দাতা মেলেনি।")}
              </p>
            ) : (
              filtered.map((row) => (
                <label
                  key={row.id}
                  className="flex min-h-[3.5rem] cursor-pointer items-center gap-3 px-4 py-3 hover:bg-surface-2"
                >
                  {canManageConsent && (
                    <input
                      type="checkbox"
                      className="h-4 w-4"
                      checked={selected.has(row.id)}
                      onChange={() => toggle(row.id)}
                    />
                  )}
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blood-50 text-xs font-bold text-blood dark:bg-blood-950 dark:text-blood-300">
                    {row.blood_group}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-ink">
                      {row.full_name}
                    </span>
                    <span className="block truncate text-xs text-ink-3">
                      {row.upazila}
                      {row.public_consent_at && (
                        <> · {t("সম্মতি")}: {bnDate(new Date(row.public_consent_at), lang)}</>
                      )}
                      {row.public_consent_source === "offline_campaign" &&
                        ` · ${t("অফলাইনে সংগ্রহ")}`}
                    </span>
                  </span>
                  {row.public_visible ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-success-50 px-2 py-1 text-xs font-bold text-success dark:bg-success-950 dark:text-success-300">
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      {t("প্রকাশ্য")}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2 py-1 text-xs font-bold text-ink-3">
                      <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                      {t("গোপন")}
                    </span>
                  )}
                </label>
              ))
            )}
          </Card>

          <p className="text-xs text-ink-3">
            {t("প্রকাশ্য তালিকায় যায়")}{" "}
            <Link href="/donors" className="font-semibold text-brand underline">
              /donors
            </Link>{" "}
            — {t("সেখানে নাম, গ্রুপ ও উপজেলা দেখা যায়; ফোন কখনো নয়।")}
          </p>
        </>
      )}

      {tab === "audit" && (
        <div className="space-y-3">
          {eventsLoading && <div className="card h-48 animate-pulse" />}
          {eventsError && <StatusLine kind="error">{eventsError}</StatusLine>}
          {!eventsLoading && !eventsError && (
            <Card className="overflow-x-auto" role="region" aria-label={t("সারণি — পাশে স্ক্রল করা যায়")} tabIndex={0}>
              <table className="w-full min-w-[36rem] text-left text-sm" aria-label={t("দাতার নম্বর কে কখন দেখেছেন")}>
                <thead className="bg-surface-2 text-xs uppercase text-ink-3">
                  <tr>
                    <th scope="col" className="px-4 py-3">{t("সময়")}</th>
                    <th scope="col" className="px-4 py-3">{t("দাতা")}</th>
                    <th scope="col" className="px-4 py-3">{t("দেখেছেন")}</th>
                    <th scope="col" className="px-4 py-3">{t("মাধ্যম")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line dark:divide-white/10">
                  {events.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-ink-3">
                        {t("এখনো কোনো নম্বর দেখা হয়নি।")}
                      </td>
                    </tr>
                  ) : (
                    events.map((event, index) => (
                      <tr key={`${event.event_at}-${index}`}>
                        <td className="px-4 py-3 text-ink-2">
                          {bnDate(new Date(event.event_at), lang)}
                        </td>
                        <td className="px-4 py-3 font-medium text-ink">
                          {event.donor_name ?? "—"}{" "}
                          <span className="text-xs text-ink-3">{event.donor_group}</span>
                        </td>
                        <td className="px-4 py-3 text-ink-2">
                          {event.accessed_name ?? "—"}{" "}
                          <span className="text-xs text-ink-3">{event.accessed_role}</span>
                        </td>
                        <td className="px-4 py-3 text-ink-2">{event.channel ?? "—"}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </Card>
          )}
          <p className="text-xs text-ink-3">
            {t(
              "দাতার ফোন নম্বর কে দেখলেন, কখন দেখলেন — প্রতিটি ঘটনা স্বয়ংক্রিয়ভাবে সংরক্ষিত হয়। এটি জবাবদিহি নিশ্চিত করে।",
            )}
          </p>
        </div>
      )}
    </div>
  );
}
