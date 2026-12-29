"use client";

// দলের জন্য সক্রিয় রক্তের অনুরোধ, আর কে কোনটির দায়িত্ব নিয়েছেন।
// রোগীর নাম বা ফোন এখানে আসে না; যোগাযোগ অনুরোধের পাতা থেকেই হয়।
// অনুমতির আসল সীমা ডেটাবেসে (list_active_requests_for_staff, is_staff)।

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import BloodGroupBadge from "@/components/BloodGroupBadge";
import { StatusLine } from "@/components/ui/StatusLine";
import { Card } from "@/components/ui/Card";
import { dbErrorMessage } from "@/lib/dbError";
import { num, shortDate } from "@/lib/format";
import { isAdminRole, isStaffRole } from "@/lib/roles";
import { useTr } from "@/lib/useLang";
import { getBrowserClient } from "@/lib/supabase/lazy";

export type ActiveRequest = {
  id: string;
  blood_group: string;
  units_needed: number;
  blood_component: string | null;
  hospital: string;
  district: string;
  upazila: string;
  needed_date: string;
  created_at: string;
  claimed_by_name: string | null;
  claimed_by_me: boolean;
};

export default function ActiveRequests({ role }: { role: string | null }) {
  const { t, lang } = useTr();
  const [rows, setRows] = useState<ActiveRequest[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const staff = isStaffRole(role);

  const load = useCallback(async () => {
    const supabase = await getBrowserClient();
    const { data, error } = await supabase.rpc("list_active_requests_for_staff");
    const ok = !error && Array.isArray(data);
    setFailed(!ok);
    if (ok) setRows(data as ActiveRequest[]);
  }, []);

  useEffect(() => {
    if (!staff) return;
    void load();
    // Telegram থেকে ফিরে এলে অন্যদের নেওয়া দায়িত্বও দেখা যায়।
    const refresh = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [staff, load]);

  if (!staff) return null;

  async function change(id: string, action: "claim_blood_request" | "release_blood_request") {
    setBusy(id);
    setMessage(null);
    const supabase = await getBrowserClient();
    const { error } = await supabase.rpc(action, { p_request_id: id });
    if (error) {
      setMessage(
        error.code === "23505"
          ? t("অন্য একজন আগেই এই অনুরোধের দায়িত্ব নিয়েছেন।")
          : error.code === "P0002"
            ? t("অনুরোধটি আর সক্রিয় নেই।")
            : dbErrorMessage(error, lang),
      );
    }
    await load();
    setBusy(null);
  }

  return (
    <section aria-labelledby="active-requests" className="my-6 space-y-3">
      <h2 id="active-requests" className="font-display text-lg font-bold text-ink">
        {t("সক্রিয় রক্তের অনুরোধ")}
        {rows && rows.length > 0 && ` (${num(rows.length, lang)})`}
      </h2>
      {message && <StatusLine kind="error">{message}</StatusLine>}
      {failed && (
        <div className="space-y-2">
          <StatusLine kind="error">{t("অনুরোধের তালিকা লোড করা যায়নি।")}</StatusLine>
          <button type="button" className="btn-outline btn-sm" onClick={() => void load()}>
            {t("আবার চেষ্টা করুন")}
          </button>
        </div>
      )}
      {!failed && rows === null && <p role="status" className="text-sm text-ink-2">{t("লোড হচ্ছে…")}</p>}
      {!failed && rows?.length === 0 && (
        <p className="text-sm text-ink-2">{t("এখন কোনো সক্রিয় রক্তের অনুরোধ নেই।")}</p>
      )}
      {rows && rows.length > 0 && (
        <ul className="grid gap-3 lg:grid-cols-2">
          {rows.map((r) => {
            const place = `${t(r.upazila)}, ${r.hospital}`;
            const about = `${r.blood_group}, ${place}`;
            return (
              <Card as="li" key={r.id} className="flex flex-col gap-3 p-4">
                <div className="flex items-start gap-3">
                  <BloodGroupBadge group={r.blood_group} />
                  <div className="min-w-0 flex-1 text-sm text-ink-2">
                    <p className="font-semibold text-ink">
                      {num(r.units_needed, lang)} {t("ব্যাগ")} · {shortDate(r.needed_date, lang)}
                    </p>
                    <p className="break-words">{place}</p>
                    <p className="break-words font-medium text-ink">
                      {r.claimed_by_me
                        ? t("আপনি দেখছেন")
                        : r.claimed_by_name
                          ? `${t("দেখছেন:")} ${r.claimed_by_name}`
                          : t("এখনো কেউ দায়িত্ব নেননি")}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {!r.claimed_by_name && (
                    <button
                      type="button"
                      className="btn-primary min-h-[44px]"
                      disabled={busy !== null}
                      aria-label={`${t("আমি দেখছি")}: ${about}`}
                      onClick={() => void change(r.id, "claim_blood_request")}
                    >
                      {t("আমি দেখছি")}
                    </button>
                  )}
                  <Link href={`/requests/${r.id}`} className="btn-outline min-h-[44px]" aria-label={`${t("বিস্তারিত দেখুন")}: ${about}`}>
                    {t("বিস্তারিত দেখুন")}
                  </Link>
                  {r.claimed_by_name && (r.claimed_by_me || isAdminRole(role)) && (
                    <button
                      type="button"
                      className="btn-outline min-h-[44px]"
                      disabled={busy !== null}
                      aria-label={`${t("দায়িত্ব ছেড়ে দিন")}: ${about}`}
                      onClick={() => void change(r.id, "release_blood_request")}
                    >
                      {t("দায়িত্ব ছেড়ে দিন")}
                    </button>
                  )}
                </div>
              </Card>
            );
          })}
        </ul>
      )}
    </section>
  );
}
