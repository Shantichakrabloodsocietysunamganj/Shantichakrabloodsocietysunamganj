"use client";

// শুধু অ্যাডমিন: Telegram বট আসলেই বার্তা পৌঁছাচ্ছে কি না তার স্বাস্থ্য-কার্ড।
// request_alerts টেবিল বন্ধ (RLS + grant নেই), তাই ডেটা আসে
// alert_delivery_status() RPC থেকে — সেটিও শুধু is_admin()-এ চলে।
// "পরীক্ষা বার্তা" বোতামটি send_test_alert() ডাকে: একই vault secret ও
// pg_net পথ ব্যবহার করে, তাই পাস করলে আসল অনুরোধও পৌঁছাবে।

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Card } from "@/components/ui/Card";
import { StatusLine } from "@/components/ui/StatusLine";
import { isAdminRole } from "@/lib/roles";
import { useTr } from "@/lib/useLang";
import { num, shortDate, localeOf } from "@/lib/format";
import { getBrowserClient } from "@/lib/supabase/lazy";

type Health = {
  configured: boolean;
  last_sent_at: string | null;
  last_attempt_at: string | null;
  waiting: number;
  failed: number;
  last_error: string | null;
  sent_24h: number;
  last_http_status: number | null;
  last_http_at: string | null;
  cron_last_run: string | null;
  cron_ok: boolean | null;
};

/** তারিখ+সময়, UI ভাষা অনুযায়ী (বাংলায় বাংলা অঙ্ক) */
function stamp(value: string | null, lang: "bn" | "en"): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  const time = d.toLocaleTimeString(localeOf(lang), { hour: "2-digit", minute: "2-digit" });
  return `${shortDate(d, lang)}, ${time}`;
}

export default function AlertDelivery({ role }: { role: string | null }) {
  const { t, lang } = useTr();
  const admin = isAdminRole(role);
  const [health, setHealth] = useState<Health | null>(null);
  const [failed, setFailed] = useState(false);
  const [sending, setSending] = useState(false);
  const [note, setNote] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const alive = useRef(true);

  const load = useCallback(async () => {
    const supabase = await getBrowserClient();
    const { data, error } = await supabase.rpc("alert_delivery_status");
    if (!alive.current) return;
    const row = Array.isArray(data) ? (data[0] as Health | undefined) : (data as Health | null);
    if (error || !row) {
      setFailed(true);
      return;
    }
    setFailed(false);
    setHealth(row);
  }, []);

  useEffect(() => {
    alive.current = true;
    if (!admin) return;
    void load();
    return () => {
      alive.current = false;
    };
  }, [admin, load]);

  // পাঠানোর পর pg_net-এর উত্তর আসতে কয়েক সেকেন্ড লাগে — একবার দেরিতে রিফ্রেশ।
  useEffect(() => {
    if (!note || note.kind !== "ok") return;
    const id = window.setTimeout(() => void load(), 4000);
    return () => window.clearTimeout(id);
  }, [note, load]);

  if (!admin) return null;

  async function sendTest() {
    setSending(true);
    setNote(null);
    const supabase = await getBrowserClient();
    const { error } = await supabase.rpc("send_test_alert");
    setSending(false);
    setNote(
      error
        ? { kind: "error", text: t("পরীক্ষা বার্তা পাঠানো যায়নি।") }
        : { kind: "ok", text: t("বার্তা পাঠানো হয়েছে — কয়েক সেকেন্ড পর টেলিগ্রাম দেখুন।") },
    );
    if (!error) void load();
  }

  const httpOk = health?.last_http_status === null || health?.last_http_status === 200;

  return (
    <section aria-labelledby="alert-delivery" className="my-6 space-y-3">
      <h2 id="alert-delivery" className="font-display text-lg font-bold text-ink">
        {t("Telegram সতর্কতা (শুধু অ্যাডমিন)")}
      </h2>

      {failed && (
        <StatusLine kind="error">{t("সতর্কতার অবস্থা লোড করা যায়নি।")}</StatusLine>
      )}

      {!failed && health === null && (
        <p role="status" className="text-sm text-ink-2">
          {t("লোড হচ্ছে…")}
        </p>
      )}

      {health && (
        <Card className="space-y-4 p-4">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span
              className={`rounded-full px-3 py-1 font-medium ${
                health.configured
                  ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-100"
                  : "bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-100"
              }`}
            >
              {health.configured ? t("বট চালু") : t("বট সেট করা হয়নি")}
            </span>
            <span
              className={`rounded-full px-3 py-1 font-medium ${
                health.cron_ok === false
                  ? "bg-rose-100 text-rose-900 dark:bg-rose-900/40 dark:text-rose-100"
                  : "bg-sky-100 text-sky-900 dark:bg-sky-900/40 dark:text-sky-100"
              }`}
            >
              {health.cron_ok === false ? t("রিট্রাই জবে সমস্যা") : t("রিট্রাই জব ঠিক আছে")}
            </span>
          </div>

          <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-ink-2">{t("শেষ পাঠানো")}</dt>
              <dd className="font-medium text-ink">{stamp(health.last_sent_at, lang)}</dd>
            </div>
            <div>
              <dt className="text-ink-2">{t("শেষ চেষ্টা")}</dt>
              <dd className="font-medium text-ink">{stamp(health.last_attempt_at, lang)}</dd>
            </div>
            <div>
              <dt className="text-ink-2">{t("২৪ ঘণ্টায় পাঠানো")}</dt>
              <dd className="font-medium text-ink">{num(health.sent_24h, lang)}</dd>
            </div>
            <div>
              <dt className="text-ink-2">{t("অপেক্ষমাণ")}</dt>
              <dd className="font-medium text-ink">{num(health.waiting, lang)}</dd>
            </div>
            <div>
              <dt className="text-ink-2">{t("ব্যর্থ")}</dt>
              <dd className="font-medium text-ink">{num(health.failed, lang)}</dd>
            </div>
            <div>
              <dt className="text-ink-2">{t("শেষ উত্তর")}</dt>
              <dd className="font-medium text-ink">
                {health.last_http_status === null
                  ? "—"
                  : `${num(health.last_http_status, lang)} · ${stamp(health.last_http_at, lang)}`}
              </dd>
            </div>
          </dl>

          {health.configured && health.sent_24h === 0 && health.last_sent_at === null && (
            <p className="text-sm text-ink-2">
              {t("এখনো কোনো অনুরোধের বার্তা পাঠানো হয়নি — নিচের বোতামে পরীক্ষা করুন।")}
            </p>
          )}

          {health.last_http_status !== null && !httpOk && (
            <StatusLine kind="error">
              {t("Telegram শেষ বার্তাটি গ্রহণ করেনি।")} ({num(health.last_http_status ?? 0, lang)})
            </StatusLine>
          )}

          {health.last_error && (
            <p className="rounded-lg bg-surface-2 px-3 py-2 text-xs text-ink-2">
              {t("শেষ ত্রুটি")}: <span className="font-mono">{health.last_error}</span>
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              className="btn-primary min-h-[44px]"
              disabled={sending}
              onClick={() => void sendTest()}
            >
              {sending ? t("পাঠানো হচ্ছে…") : t("পরীক্ষা বার্তা পাঠান")}
            </button>
            <button
              type="button"
              className="btn-ghost min-h-[44px]"
              disabled={sending}
              onClick={() => void load()}
            >
              {t("রিফ্রেশ")}
            </button>
            {note && <StatusLine kind={note.kind}>{note.text}</StatusLine>}
          </div>
        </Card>
      )}
    </section>
  );
}
