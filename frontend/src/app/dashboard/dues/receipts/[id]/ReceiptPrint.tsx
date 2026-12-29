"use client";

// =============================================================
//  ReceiptPrint — ডিজিটাল রসিদ (প্রিন্ট/PDF)
// -----------------------------------------------------------
//  কেন: চাঁদা জমা দেওয়ার পর সদস্যের হাতে কিছুই থাকত না — শুধু
//  "রেকর্ড হয়েছে" লেখা। ক্যাশিয়ারের কাছে টাকা দেওয়ার পর একটি
//  রসিদই প্রমাণ, আর প্রিন্ট ছাড়া সেটি SMS-এ পাঠানো যায় না।
//
//  নিরাপত্তা: শুধু `get_dues_receipt()`-এর allow-list কলাম, আর
//  RPC নিজেই যাচাই করে — সদস্য শুধু নিজের রসিদ পাবেন, অন্যের
//  রসিদের আইডি দিলে কিছুই ফেরে না।
// =============================================================

import { useCallback, useEffect, useState } from "react";
import ReceiptLookup from "@/components/dashboard/ReceiptLookup";
import Link from "next/link";
import { ArrowLeft, BadgeCheck, Printer, TriangleAlert } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/lazy";
import { site } from "@/data/site";
import { useTr } from "@/lib/useLang";
import { fmtDate, num } from "@/lib/format";
import { MONTH_NAMES } from "@/lib/dues";
import { dbErrorMessage } from "@/lib/dbError";
import { StatusLine, type StatusKind } from "@/components/ui/StatusLine";
import { methodLabel } from "@/data/payment";

export type Receipt = {
  id: string;
  member_id: string;
  full_name: string | null;
  member_no: string | null;
  blood_group: string | null;
  upazila: string | null;
  dues_year: number;
  dues_month: number;
  amount: number | string;
  paid_on: string;
  method: string | null;
  voucher_no: string | null;
  recorded_by: string | null;
  receipt_code: string;
  voided: boolean;
};

export default function ReceiptPrint({ id }: { id: string }) {
  const { t: tx, lang, en } = useTr();
  const [loading, setLoading] = useState(true);
  const [row, setRow] = useState<Receipt | null>(null);
  const [status, setStatus] = useState<{ kind: StatusKind; text: string } | null>(null);

  const load = useCallback(async () => {
    const supabase = await getBrowserClient();
    setLoading(true);
    setStatus(null);
    const { data, error } = await supabase.rpc("get_dues_receipt", { p_id: id });
    if (error) {
      setStatus({ kind: "error", text: dbErrorMessage(error, lang) });
      setRow(null);
    } else {
      const first = Array.isArray(data) ? (data[0] as Receipt | undefined) : undefined;
      setRow(
        first
          ? { ...first, amount: Number(first.amount) }
          : null,
      );
    }
    setLoading(false);
  }, [id, lang]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="container-page space-y-3 py-10">
        <div className="card h-24 animate-pulse" />
        <div className="card h-72 animate-pulse" />
      </div>
    );
  }

  if (!row) {
    return (
      <div className="container-page py-16 text-center">
        <TriangleAlert className="mx-auto h-9 w-9 text-warning" aria-hidden />
        <p className="mt-3 font-semibold text-ink">
          {status ? (en ? "Could not load this receipt" : "রসিদ লোড করা যায়নি") : tx("এই রসিদটি পাওয়া যায়নি, অথবা এটি আপনার নয়।")}
        </p>
        <p className="mt-2 text-sm text-ink-2">{en ? "Sign in with the paying member’s account. Viewing another member’s receipt requires authorized finance access." : "নিজের চাঁদার রসিদ দেখতে সংশ্লিষ্ট অ্যাকাউন্টে লগইন করুন। অন্য সদস্যের রসিদের কপি দেখতে ক্যাশিয়ার বা পদাধিকারের অনুমতি লাগে।"}</p>
        {status && <button className="btn-outline mt-3" type="button" onClick={load}>{en ? "Retry" : "আবার চেষ্টা করুন"}</button>}
        {status && (
          <div className="mt-4 text-left">
            <StatusLine kind={status.kind}>{status.text}</StatusLine>
          </div>
        )}
        <Link href="/dashboard/dues/receipts" className="btn-outline btn-sm mt-5">
          <ArrowLeft className="h-4 w-4" />
          {tx("সব রসিদে ফিরুন")}
        </Link>
      </div>
    );
  }

  const month = MONTH_NAMES[lang][row.dues_month - 1]?.full ?? String(row.dues_month);
  const methodText = methodLabel(row.method, lang);

  return (
    <div className="container-page py-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link href="/dashboard/dues/receipts" className="btn-ghost btn-sm">
          <ArrowLeft className="h-4 w-4" />
          {tx("সব রসিদ")}
        </Link>
        <button onClick={() => window.print()} className="btn-primary btn-sm">
          <Printer className="h-4 w-4" />
          {tx("প্রিন্ট / PDF সংরক্ষণ")}
        </button>
      </div>

      <article
        className="mx-auto max-w-2xl rounded-2xl border border-line bg-surface p-6 shadow-card sm:p-8"
        aria-labelledby="receipt-title"
      >
        <header className="flex items-start justify-between gap-4 border-b border-line pb-4">
          <div>
            <p className="font-display text-lg font-bold text-ink">{tx(site.name)}</p>
            <p className="text-xs text-ink-3">{tx("চাঁদা পরিশোধের রসিদ")}</p>
          </div>
          <div className="text-right">
            <p className="font-mono text-sm font-bold tracking-wide text-brand">
              {row.receipt_code}
            </p>
            <p className="text-xs text-ink-3">{tx("রসিদ নং")}</p>
          </div>
        </header>

        {row.voided && (
          <p className="mt-4 rounded-xl border border-blood-200 bg-blood-50 px-4 py-2.5 text-sm font-semibold text-blood dark:border-blood-800 dark:bg-blood-950 dark:text-blood-300">
            {tx("এই রসিদটি বাতিল করা হয়েছে — লেজারে বিপরীত এন্ট্রি হয়েছে।")}
          </p>
        )}

        <h1 id="receipt-title" className="mt-5 text-sm font-bold text-ink-2">
          {tx("সদস্যের তথ্য")}
        </h1>
        <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
          <Row label={tx("নাম")} value={row.full_name ?? "—"} />
          <Row label={tx("সদস্য নং")} value={row.member_no ?? "—"} />
          <Row label={tx("রক্তের গ্রুপ")} value={row.blood_group ?? "—"} />
          <Row label={tx("উপজেলা")} value={row.upazila ?? "—"} />
        </dl>

        <h2 className="mt-6 text-sm font-bold text-ink-2">{tx("পরিশোধের বিবরণ")}</h2>
        <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
          <Row label={tx("যে মাসের চাঁদা")} value={`${month} ${num(row.dues_year, lang)}`} />
          <Row label={tx("জমার তারিখ")} value={fmtDate(row.paid_on, lang)} />
          <Row label={tx("মাধ্যম")} value={methodText} />
          <Row label={tx("ভাউচার নং")} value={row.voucher_no ?? "—"} />
          <Row label={tx("গ্রহণকারী")} value={row.recorded_by ?? "—"} />
          <Row label={tx("অবস্থা")} value={row.voided ? tx("বাতিল") : tx("পরিশোধিত")} />
        </dl>

        <div className="mt-6 flex items-center justify-between rounded-xl bg-tint px-4 py-3">
          <span className="text-sm font-semibold text-on-tint">{row.voided ? (en ? "Voided amount" : "বাতিল রসিদের পরিমাণ") : tx("মোট পরিশোধিত")}</span>
          <span className={`font-display text-2xl font-extrabold text-brand ${row.voided ? "line-through" : ""}`}>
            ৳{num(Number(row.amount), lang)}
          </span>
        </div>

        <ReceiptLookup id={row.id} en={en} />
        <footer className="mt-6 flex items-start gap-2 border-t border-line pt-4 text-xs text-ink-3">
          {row.voided || !row.voucher_no ? <TriangleAlert className="h-4 w-4 shrink-0 text-warning" aria-hidden /> : <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />}
          <p>
            {en
              ? `Receipt for voucher ${row.voucher_no ?? "—"}. If any amount looks wrong, contact the finance officer with this voucher number.`
              : `ভাউচার নং ${row.voucher_no ?? "—"}-এর রসিদ। কোনো অঙ্ক ভুল মনে হলে এই ভাউচার নম্বরসহ অর্থ সম্পাদকের সঙ্গে যোগাযোগ করুন।`}
          </p>
        </footer>
      </article>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-ink-3">{label}</dt>
      <dd className="break-words font-medium text-ink">{value}</dd>
    </div>
  );
}
