"use client";

// =============================================================
// নম্বর-দেখার অনুমতি (ব্যক্তি-ভিত্তিক, মেয়াদসহ)
//
// ডিফল্টে ফোন দেখতে পারেন প্রতিষ্ঠাতা, সভাপতি, সাধারণ সম্পাদক ও
// ক্যাশিয়ার। মডারেটরের ডিফল্টে নেই — প্রতিষ্ঠাতা/সভাপতি নির্দিষ্ট
// জনকে নির্দিষ্ট মেয়াদের জন্য দিতে পারেন (`grant_donor_contact_permission`)।
// মেয়াদ শেষে `has_permission()` স্বয়ংক্রিয়ভাবে সেই অনুমতি উপেক্ষা করে।
// =============================================================

import { useCallback, useEffect, useState } from "react";
import { Clock, Eye, EyeOff, KeyRound, RefreshCw, ShieldCheck } from "lucide-react";
import { useTr } from "@/lib/useLang";
import { Card } from "@/components/ui/Card";
import { dbErrorMessage } from "@/lib/dbError";
import { bnDate } from "@/lib/format";
import { roleLabelBn } from "@/lib/roles";
import { StatusLine, type StatusKind } from "@/components/ui/StatusLine";
import { usePrompt } from "@/components/ui/ConfirmDialog";
import { getBrowserClient } from "@/lib/supabase/lazy";

type StaffRow = {
  user_id: string;
  full_name: string | null;
  member_no: string | null;
  role: string;
  is_active: boolean;
  can_view_phone: boolean;
  grant_expires: string | null;
  grant_note: string | null;
};

const DURATIONS = [
  { days: 1, label: "১ দিন" },
  { days: 7, label: "৭ দিন" },
  { days: 30, label: "৩০ দিন" },
  { days: 90, label: "৯০ দিন" },
];

export default function PhoneAccessPanel() {
  const { t: tx, lang } = useTr();
  const ask = usePrompt();

  const [rows, setRows] = useState<StaffRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [status, setStatus] = useState<{ kind: StatusKind; text: string } | null>(null);
  const [days, setDays] = useState(30);

  const load = useCallback(async () => {
    setLoading(true);
    const supabase = await getBrowserClient();
    const { data, error } = await supabase.rpc("get_staff_permissions");
    setLoading(false);
    if (error) {
      setStatus({ kind: "error", text: dbErrorMessage(error, lang) });
      return;
    }
    setRows((data as StaffRow[]) ?? []);
  }, [lang]);

  useEffect(() => {
    void load();
  }, [load]);

  const grant = async (row: StaffRow) => {
    const note = await ask({
      title: `${row.full_name ?? ""} — ${tx("নম্বর দেখার অনুমতি")}`,
      description: tx(
        "কেন এই অনুমতি দিচ্ছেন তা লিখুন (যেমন: রক্তের অনুরোধ সমন্বয়ের দায়িত্ব)। প্রতিটি নম্বর-দেখা আলাদাভাবে অডিট হবে।",
      ),
      prompt: {
        label: tx("কারণ / নোট"),
        minLength: 3,
        maxLength: 200,
        placeholder: tx("যেমন: ইভেন্টের জন্য দাতাদের সাথে যোগাযোগ"),
      },
      confirmLabel: tx("অনুমতি দিন"),
    });
    if (!note) {
      setStatus({ kind: "info", text: tx("নোট ছাড়া অনুমতি দেওয়া হয়নি।") });
      return;
    }
    setBusy(row.user_id);
    const supabase = await getBrowserClient();
    const { error } = await supabase.rpc("grant_donor_contact_permission", {
      p_user_id: row.user_id,
      p_days: days,
      p_note: note,
    });
    setBusy(null);
    if (error) {
      setStatus({ kind: "error", text: dbErrorMessage(error, lang) });
      return;
    }
    setStatus({
      kind: "ok",
      text: `${row.full_name ?? ""} — ${tx("{days} দিনের জন্য অনুমতি দেওয়া হয়েছে।").replace("{days}", String(days))}`,
    });
    await load();
  };

  const revoke = async (row: StaffRow) => {
    setBusy(row.user_id);
    const supabase = await getBrowserClient();
    const { error } = await supabase.rpc("revoke_donor_contact_permission", {
      p_user_id: row.user_id,
    });
    setBusy(null);
    if (error) {
      setStatus({ kind: "error", text: dbErrorMessage(error, lang) });
      return;
    }
    setStatus({ kind: "ok", text: `${row.full_name ?? ""} — ${tx("অনুমতি প্রত্যাহার হয়েছে।")}` });
    await load();
  };

  const grantable = rows.filter((r) => !r.can_view_phone);
  const active = rows.filter((r) => r.can_view_phone);

  return (
    <Card as="section" className="p-5" aria-labelledby="phone-access-heading">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="phone-access-heading"
          className="flex items-center gap-2 font-semibold text-ink"
        >
          <KeyRound className="h-4 w-4 text-brand" aria-hidden="true" />
          {tx("নম্বর দেখার অনুমতি")}
        </h2>
        <button
          type="button"
          onClick={() => void load()}
          className="btn-ghost btn-sm min-h-11"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          {tx("রিফ্রেশ")}
        </button>
      </div>

      <p className="mt-1 text-xs leading-relaxed text-ink-3">
        {tx(
          "দাতার ফোন নম্বর কেবল অনুমতিপ্রাপ্তরা দেখতে পারেন। মডারেটরের ডিফল্টে এই অনুমতি নেই — এখান থেকে নির্দিষ্ট মেয়াদের জন্য দেওয়া যায়। মেয়াদ শেষে অনুমতি নিজে থেকেই বন্ধ হয়ে যায়।",
        )}
      </p>

      {status && (
        <div className="mt-3">
          <StatusLine kind={status.kind}>{status.text}</StatusLine>
        </div>
      )}

      {loading ? (
        <div className="mt-4 h-24 animate-pulse rounded-xl bg-surface-2" />
      ) : (
        <>
          {grantable.length > 0 && (
            <div className="mt-4">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-ink-3">
                  {tx("অনুমতি দিন")} ({grantable.length})
                </span>
                <div className="ml-auto flex items-center gap-1 rounded-lg bg-surface-2 p-0.5">
                  {DURATIONS.map((option) => (
                    <button
                      key={option.days}
                      type="button"
                      onClick={() => setDays(option.days)}
                      aria-pressed={days === option.days}
                      className={`min-h-9 rounded-md px-2.5 text-xs font-bold ${
                        days === option.days ? "bg-surface text-ink shadow-xs" : "text-ink-3"
                      }`}
                    >
                      {tx(option.label)}
                    </button>
                  ))}
                </div>
              </div>
              <ul className="divide-y divide-line dark:divide-white/10">
                {grantable.map((row) => (
                  <li key={row.user_id} className="flex flex-wrap items-center gap-2 py-2">
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-sm font-medium text-ink">
                        {row.full_name ?? "—"}
                        {row.member_no && (
                          <span className="ml-1.5 text-[11px] text-ink-3">#{row.member_no}</span>
                        )}
                      </span>
                      <span className="text-[11px] text-ink-3">{tx(roleLabelBn(row.role))}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => void grant(row)}
                      disabled={busy === row.user_id}
                      className="btn-outline btn-sm min-h-11"
                    >
                      <Eye className="h-4 w-4" aria-hidden="true" />
                      {tx("অনুমতি দিন")}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-4">
            <p className="mb-2 text-xs font-semibold text-ink-3">
              {tx("যাঁরা এখন নম্বর দেখতে পারেন")} ({active.length})
            </p>
            <ul className="divide-y divide-line dark:divide-white/10">
              {active.map((row) => {
                const isRoleDefault = row.grant_expires === null && row.grant_note === null;
                return (
                  <li key={row.user_id} className="flex flex-wrap items-center gap-2 py-2">
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-sm font-medium text-ink">
                        {row.full_name ?? "—"}
                        {row.member_no && (
                          <span className="ml-1.5 text-[11px] text-ink-3">#{row.member_no}</span>
                        )}
                      </span>
                      <span className="flex flex-wrap items-center gap-x-2 text-[11px] text-ink-3">
                        <span>{tx(roleLabelBn(row.role))}</span>
                        {isRoleDefault ? (
                          <span className="inline-flex items-center gap-0.5 text-success">
                            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                            {tx("পদ অনুযায়ী")}
                          </span>
                        ) : (
                          row.grant_expires && (
                            <span className="inline-flex items-center gap-0.5">
                              <Clock className="h-3 w-3" aria-hidden="true" />
                              {tx("পর্যন্ত")}: {bnDate(new Date(row.grant_expires), lang)}
                            </span>
                          )
                        )}
                        {row.grant_note && <span>· {row.grant_note}</span>}
                      </span>
                    </span>
                    {!isRoleDefault && (
                      <button
                        type="button"
                        onClick={() => void revoke(row)}
                        disabled={busy === row.user_id}
                        className="btn-ghost btn-sm min-h-11 text-blood"
                      >
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                        {tx("প্রত্যাহার")}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </>
      )}
    </Card>
  );
}
