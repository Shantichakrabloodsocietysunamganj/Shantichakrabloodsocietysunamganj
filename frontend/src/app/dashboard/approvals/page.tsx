"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ClipboardList, Plus, X } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/lazy";
import { isStaffRole, roleHas } from "@/lib/roles";
import { num, shortDate } from "@/lib/format";
import { Card } from "@/components/ui/Card";
import { useTr } from "@/lib/useLang";
import { dbErrorMessage } from "@/lib/dbError";
import { StatusLine, type StatusKind } from "@/components/ui/StatusLine";
import { LockKeyhole } from "lucide-react";

// =============================================================
// অ্যাপ্রুভাল ওয়ার্কফ্লো — গুরুত্বপূর্ণ পরিবর্তনের অনুরোধ ও অনুমোদন
// • যেকোনো স্টাফ/সদস্য-পদাধিকারী অনুরোধ দিতে পারেন
// • প্রতিষ্ঠাতা/সভাপতি/সা.সম্পাদক (admin tier) অনুমোদন/প্রত্যাখ্যান করেন
// • প্রতিটি সিদ্ধান্ত অনুরোধেই সংরক্ষিত হয় (reviewed_by/review_note)
// =============================================================

type ApprovalRow = {
  id: string;
  requested_by: string;
  request_type: string;
  target_table: string | null;
  target_id: string | null;
  payload: { note?: string; [k: string]: unknown };
  status: "pending" | "approved" | "rejected";
  reviewed_by: string | null;
  review_note: string | null;
  created_at: string;
  reviewed_at: string | null;
};

/** request_type → পড়ার মতো লেবেল (ফোন-পরিবর্তন এখন নিজস্ব ধরন)। */
const REQUEST_TYPE_LABELS: Record<string, string> = {
  donor_change: "ডোনার তথ্য পরিবর্তন",
  settings_change: "সেটিংস পরিবর্তন",
  org_change: "সংগঠন পরিবর্তন",
  phone_change: "ফোন নম্বর পরিবর্তন",
  finance_entry: "আর্থিক এন্ট্রির অনুমোদন (১০,০০০+)",
  finance_void: "আর্থিক বাতিলের অনুমোদন (১০,০০০+)",
  other: "অন্যান্য",
};

const REQUEST_TYPES = [
  { value: "donor_change", label: "ডোনার তথ্য পরিবর্তন" },
  { value: "settings_change", label: "সেটিংস পরিবর্তন" },
  { value: "org_change", label: "সংগঠন পরিবর্তন" },
  { value: "other", label: "অন্যান্য" },
];

export default function ApprovalsPage() {
  const { lang, t } = useTr();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [rows, setRows] = useState<ApprovalRow[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [tab, setTab] = useState<"pending" | "approved" | "rejected" | "all">("pending");
  const [status, setStatus] = useState<{ kind: StatusKind; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ request_type: "donor_change", note: "" });
  const [reviewNote, setReviewNote] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    const supabase = await getBrowserClient();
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
    // অনুমোদন-ডেস্ক স্টাফ-স্তরের; তবে নম্বর বদলের অনুমোদন কেবল
    // admin-tier-এর (ডেটাবেসের `review_phone_change()`)।
    const staff = isStaffRole(profile?.role);
    if (!staff) {
      setLoading(false);
      return;
    }
    setUserId(user.id);
    setIsAdmin(
      roleHas(profile?.role, "members.manage") ||
        roleHas(profile?.role, "site.identity.manage"),
    );

    const [{ data: reqs }, { data: profs }] = await Promise.all([
      supabase
        .from("approval_requests")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200),
      supabase.from("profiles").select("id, full_name"),
    ]);
    setRows((reqs ?? []) as ApprovalRow[]);
    const map: Record<string, string> = {};
    for (const p of (profs ?? []) as { id: string; full_name: string | null }[])
      map[p.id] = p.full_name ?? "—";
    setNames(map);
    setLoading(false);
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  const visible = useMemo(
    () => (tab === "all" ? rows : rows.filter((r) => r.status === tab)),
    [rows, tab],
  );

  const submit = async (e: React.FormEvent) => {
    const supabase = await getBrowserClient();
    e.preventDefault();
    if (!userId || saving) return;
    if (!form.note.trim()) {
      setStatus({ kind: "info", text: t("অনুরোধের বিবরণ লিখুন।") });
      return;
    }
    setSaving(true);
    setStatus(null);
    const { error } = await supabase.from("approval_requests").insert({
      requested_by: userId,
      request_type: form.request_type,
      payload: { note: form.note.trim() },
    });
    setSaving(false);
    if (error) setStatus({ kind: "error", text: dbErrorMessage(error, lang) });
    else {
      setStatus({ kind: "ok", text: t("অনুরোধ জমা হয়েছে — পদাধিকারীরা দেখবেন।") });
      setForm({ ...form, note: "" });
      await load();
    }
  };

  const review = async (r: ApprovalRow, decision: "approved" | "rejected") => {
    const supabase = await getBrowserClient();
    if (!userId) return;
    setSaving(true);
    setStatus(null);

    /**
     * ফোন-পরিবর্তনের অনুরোধ শুধু status বদলালে হবে না — নম্বরটাও বদলাতে
     * হবে। সেটি `review_phone_change()` RPC করে (atomic + audited)।
     * বাকি অনুরোধ আগের মতোই সরাসরি আপডেট হয়।
     */
    if (r.request_type === "phone_change") {
      const { error } = await supabase.rpc("review_phone_change", {
        p_request_id: r.id,
        p_approve: decision === "approved",
        p_note: reviewNote[r.id]?.trim() || null,
      });
      setSaving(false);
      if (error) {
        setStatus({ kind: "error", text: dbErrorMessage(error, lang) });
        return;
      }
      setStatus({
        kind: "ok",
        text:
          decision === "approved"
            ? t("ফোন নম্বর পরিবর্তন অনুমোদিত ও প্রয়োগ হয়েছে।")
            : t("ফোন পরিবর্তনের অনুরোধ প্রত্যাখ্যাত হয়েছে।"),
      });
      await load();
      return;
    }

    /**
     * আর্থিক ১০,০০০+ এন্ট্রি/বাতিল শুধু status বদলালে হবে না — সেই কাজটাও
     * হতে হবে (G6)। `review_finance_approval()` অনুমোদনসহ এন্ট্রি/বাতিল
     * করে এবং নিজের অনুরোধ নিজে অনুমোদন দেওয়া যায় না। সরাসরি update
     * RLS-এই ব্লক করে।
     */
    if (r.request_type === "finance_entry" || r.request_type === "finance_void") {
      const { error } = await supabase.rpc("review_finance_approval", {
        p_request_id: r.id,
        p_approve: decision === "approved",
        p_note: reviewNote[r.id]?.trim() || null,
      });
      setSaving(false);
      if (error) {
        setStatus({ kind: "error", text: dbErrorMessage(error, lang) });
        return;
      }
      setStatus({
        kind: "ok",
        text:
          decision === "approved"
            ? t("অনুমোদিত — সংশ্লিষ্ট আর্থিক কাজ সম্পন্ন হয়েছে।")
            : t("⛔ অনুরোধ প্রত্যাখ্যাত হয়েছে।"),
      });
      await load();
      return;
    }

    const { error } = await supabase
      .from("approval_requests")
      .update({
        status: decision,
        reviewed_by: userId,
        review_note: reviewNote[r.id]?.trim() || null,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", r.id);
    setSaving(false);
    if (error) setStatus({ kind: "error", text: dbErrorMessage(error, lang) });
    else {
      setStatus({
        kind: "ok",
        text: decision === "approved"
          ? t("অনুরোধ অনুমোদিত হয়েছে।")
          : t("⛔ অনুরোধ প্রত্যাখ্যাত হয়েছে।"),
      });
      await load();
    }
  };

  if (loading) {
    return (
      <div className="container-page py-10" role="status" aria-label={t("লোড হচ্ছে…")}>
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-surface-2" />
          ))}
        </div>
      </div>
    );
  }

  if (!userId) {
    return (
      <Card className="p-10 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-surface-2 text-ink-3">
          <LockKeyhole className="h-5 w-5" strokeWidth={1.6} aria-hidden="true" />
        </span>
        <p className="mt-2 font-medium text-ink">{t("এই পাতায় প্রবেশাধিকার নেই")}</p>
        <p className="mt-1 text-sm text-ink-3">
          {t("অ্যাপ্রুভাল ওয়ার্কফ্লো শুধু পদাধিকারীরা ব্যবহার করতে পারেন।")}
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 font-display text-2xl font-extrabold tracking-tight text-ink">
          <ClipboardList className="h-6 w-6 text-brand" />
          {t("অনুমোদন ওয়ার্কফ্লো")}
        </h1>
        <p className="text-sm text-ink-2">
          {t(
            "গুরুত্বপূর্ণ পরিবর্তনের অনুরোধ জমা দিন — পদাধিকারীরা পর্যালোচনা করে সিদ্ধান্ত দেবেন।",
          )}
        </p>
      </div>

      {status && (
        <StatusLine kind={status.kind}>{status.text}</StatusLine>
      )}

      {/* নতুন অনুরোধ */}
      <Card as="form" onSubmit={submit} className="space-y-3 p-5">
        <h2 className="flex items-center gap-2 font-semibold text-ink">
          <Plus className="h-4 w-4 text-brand" />
          {t("নতুন অনুরোধ")}
        </h2>
        <div className="grid gap-3 sm:grid-cols-[14rem_1fr_auto]">
          <select
            className="input py-2"
            value={form.request_type}
            onChange={(e) => setForm({ ...form, request_type: e.target.value })}
          >
            {REQUEST_TYPES.map((rt) => (
              <option key={rt.value} value={rt.value}>
                {t(rt.label)}
              </option>
            ))}
          </select>
          <input
            className="input py-2"
            placeholder={t("কী পরিবর্তন চান — সংক্ষেপে লিখুন…")}
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
          />
          <button disabled={saving} className="btn-primary btn-sm">
            {saving ? t("পাঠানো হচ্ছে…") : t("জমা দিন")}
          </button>
        </div>
      </Card>

      {/* ট্যাব */}
      <div className="flex flex-wrap items-center gap-2">
        {(["pending", "approved", "rejected", "all"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setTab(f)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              tab === f
                ? "bg-brand-600 text-white"
                : "bg-surface-2 text-ink-2 hover:bg-tint hover:text-brand dark:bg-surface"
            }`}
          >
            {f === "pending"
              ? t("অপেক্ষমাণ")
              : f === "approved"
                ? t("অনুমোদিত")
                : f === "rejected"
                  ? t("প্রত্যাখ্যাত")
                  : t("সব")}{" "}
            <span className="opacity-70">
              ({num(f === "all" ? rows.length : rows.filter((r) => r.status === f).length, lang)})
            </span>
          </button>
        ))}
      </div>

      {/* তালিকা */}
      <div className="space-y-3">
        {visible.map((r) => (
          <Card key={r.id} className="space-y-3 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                  {t(REQUEST_TYPE_LABELS[r.request_type] ?? r.request_type)}
                  {/* ফোন-পরিবর্তনে কোন নম্বর চাওয়া হয়েছে তা দেখানো জরুরি */}
                  {r.request_type === "phone_change" && typeof r.payload?.phone === "string" && (
                    <span className="ml-1 font-mono text-xs text-ink-2">
                      → {r.payload.phone}
                    </span>
                  )}
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      r.status === "pending"
                        ? "bg-warning-50 dark:bg-warning-950 text-warning dark:text-warning-300"
                        : r.status === "approved"
                          ? "bg-success-50 dark:bg-success-950 text-success dark:text-success-300"
                          : "bg-blood-50 dark:bg-blood-950 text-blood dark:text-blood-300"
                    }`}
                  >
                    {r.status === "pending"
                      ? t("অপেক্ষমাণ")
                      : r.status === "approved"
                        ? t("অনুমোদিত")
                        : t("প্রত্যাখ্যাত")}
                  </span>
                </p>
                <p className="mt-1 max-w-xl text-sm text-ink-2">
                  {/* finance অনুরোধের পেলোড-বিবরণ আলাদা — অঙ্ক/খাত/কারণ দেখা জরুরি */}
                  {r.request_type === "finance_entry" ? (
                    <>
                      {r.payload?.txn_type === "income" ? t("আয়") : t("ব্যয়")} ·{" "}
                      {num(Number(r.payload?.amount ?? 0), lang)}৳ ·{" "}
                      {String(r.payload?.category ?? "")} ·{" "}
                      {String(r.payload?.txn_date ?? "")}
                      {typeof r.payload?.description === "string" &&
                      r.payload.description
                        ? ` — ${r.payload.description}`
                        : ""}
                    </>
                  ) : r.request_type === "finance_void" ? (
                    <>
                      ৳{num(Number(r.payload?.amount ?? 0), lang)} ·{" "}
                      {String(r.payload?.reason ?? "")}
                    </>
                  ) : (
                    String(r.payload?.note ?? "")
                  )}
                </p>
                <p className="mt-1.5 text-xs text-ink-3">
                  {t("অনুরোধকারী")}: {names[r.requested_by] ?? "—"} ·{" "}
                  {shortDate(r.created_at, lang)}
                </p>
              </div>

              {isAdmin && r.status === "pending" && (
                <div className="flex flex-col items-end gap-2">
                  <input
                    className="input w-56 py-1.5 text-xs"
                    placeholder={t("পর্যালোচনার মন্তব্য (ঐচ্ছিক)")}
                    value={reviewNote[r.id] ?? ""}
                    onChange={(e) => setReviewNote({ ...reviewNote, [r.id]: e.target.value })}
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => review(r, "approved")}
                      disabled={saving}
                      className="flex items-center gap-1 rounded-lg bg-success-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-success-600"
                    >
                      <Check className="h-3.5 w-3.5" /> {t("অনুমোদন")}
                    </button>
                    <button
                      onClick={() => review(r, "rejected")}
                      disabled={saving}
                      className="flex items-center gap-1 rounded-lg bg-blood-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blood-600"
                    >
                      <X className="h-3.5 w-3.5" /> {t("প্রত্যাখ্যান")}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {r.reviewed_at && (
              <p className="rounded-xl bg-surface-2 px-3 py-2 text-xs text-ink-2 dark:bg-surface">
                {t("পর্যালোচনা")}: {names[r.reviewed_by ?? ""] ?? "—"} ·{" "}
                {shortDate(r.reviewed_at, lang)}
                {r.review_note ? ` — ${r.review_note}` : ""}
              </p>
            )}
          </Card>
        ))}
        {visible.length === 0 && (
          <Card className="p-10 text-center text-sm text-ink-3">{t("কোনো অনুরোধ নেই।")}</Card>
        )}
      </div>

      <p className="text-xs text-ink-3">
        {t(
          "নোট: অনুমোদনের পর প্রয়োজনীয় পরিবর্তনটি সংশ্লিষ্ট পেজে প্রয়োগ করুন — এই তালিকা সিদ্ধান্তের রেকর্ড হিসেবে থাকে।",
        )}
      </p>
    </div>
  );
}
