"use client";

// =============================================================
//  Interactive bits of /admin/trust (phase23): CSV export of the
//  operations report, print-to-PDF, fraud-flag refresh/review and
//  conversation-report review. Every write is a staff-gated RPC;
//  fraud flags only ever queue human review — nothing auto-punishes.
// =============================================================

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Download, Loader2, Printer, RefreshCw, X } from "lucide-react";
import { useTr } from "@/lib/useLang";
import { dbErrorMessage } from "@/lib/dbError";
import { getBrowserClient } from "@/lib/supabase/lazy";
import { useToast } from "@/components/Toast";
import type { DailyOpsReport } from "@/lib/community";

function csvCell(v: string | number): string {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function downloadOpsReportCsv(report: DailyOpsReport) {
  const rows: Array<[string, string | number]> = [
    ["metric", "value"],
    ["period_days", report.period_days],
    ["generated_at", report.generated_at],
    ["requests_total", report.requests_total],
    ["requests_completed", report.requests_completed],
    ["requests_cancelled", report.requests_cancelled],
    ["requests_expired", report.requests_expired],
    ["requests_pending", report.requests_pending],
    ["requests_approved", report.requests_approved],
    ["unfulfilled", report.unfulfilled],
    ["donations_verified", report.donations_verified],
    ["donations_pending", report.donations_pending],
    ["donations_rejected", report.donations_rejected],
    ["new_donors", report.new_donors],
    ["new_users", report.new_users],
    ["campaigns", report.campaigns],
    ["open_reports_posts", report.open_reports_posts],
    ["open_conversation_reports", report.open_conversation_reports],
    ["open_fraud_flags", report.open_fraud_flags],
    ["by_blood_group", ""],
    ...Object.entries(report.by_blood_group ?? {}).map(
      ([k, v]) => [`blood_group:${k}`, v] as [string, string | number],
    ),
    ["by_status", ""],
    ...Object.entries(report.by_status ?? {}).map(
      ([k, v]) => [`status:${k}`, v] as [string, string | number],
    ),
  ];
  const csv = rows.map(([a, b]) => `${csvCell(a)},${csvCell(b)}`).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `shantichakra-operations-report-${report.period_days}d.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function TrustExportButtons({ report }: { report: DailyOpsReport }) {
  const { t: tx } = useTr();
  return (
    <div className="flex flex-wrap gap-2 print:hidden">
      <button
        type="button"
        onClick={() => downloadOpsReportCsv(report)}
        className="btn-outline min-h-11 px-3 text-xs"
      >
        <Download size={15} aria-hidden />
        {tx("Download CSV")}
      </button>
      <button
        type="button"
        onClick={() => window.print()}
        className="btn-outline min-h-11 px-3 text-xs"
      >
        <Printer size={15} aria-hidden />
        {tx("Print / save as PDF")}
      </button>
    </div>
  );
}

export function FraudFlagActions({ flagId }: { flagId: string }) {
  const { t: tx, lang } = useTr();
  const toast = useToast();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const review = async (status: "resolved" | "dismissed") => {
    if (busy) return;
    setBusy(true);
    try {
      const supabase = await getBrowserClient();
      const { error } = await supabase.rpc("review_fraud_flag", {
        p_flag_id: flagId,
        p_status: status,
      });
      if (error) throw error;
      toast("success", tx("Flag updated."));
      router.refresh();
    } catch (err) {
      toast("error", dbErrorMessage(err as { code?: string; message?: string }, lang));
      setBusy(false);
    }
  };

  return (
    <span className="flex shrink-0 gap-1.5 print:hidden">
      <button
        type="button"
        disabled={busy}
        onClick={() => review("resolved")}
        className="btn-outline min-h-11 px-2.5 text-xs"
        aria-label={tx("Mark flag resolved")}
      >
        <Check size={13} aria-hidden />
        {tx("Resolved")}
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => review("dismissed")}
        className="btn-outline min-h-11 px-2.5 text-xs"
        aria-label={tx("Dismiss flag")}
      >
        <X size={13} aria-hidden />
        {tx("Dismiss")}
      </button>
    </span>
  );
}

export function RefreshFraudFlagsButton() {
  const { t: tx, lang } = useTr();
  const toast = useToast();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const refresh = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const supabase = await getBrowserClient();
      const { data, error } = await supabase.rpc("refresh_fraud_flags", {});
      if (error) throw error;
      toast("success", tx("Fraud scan complete."));
      void data;
      router.refresh();
    } catch (err) {
      toast("error", dbErrorMessage(err as { code?: string; message?: string }, lang));
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={refresh}
      disabled={busy}
      className="btn-outline min-h-11 px-3 text-xs print:hidden"
    >
      {busy ? (
        <Loader2 size={15} className="animate-spin" aria-hidden />
      ) : (
        <RefreshCw size={15} aria-hidden />
      )}
      {tx("Run fraud scan")}
    </button>
  );
}

export function ConversationReportActions({ reportId }: { reportId: string }) {
  const { t: tx, lang } = useTr();
  const toast = useToast();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const review = async (status: "resolved" | "dismissed") => {
    if (busy) return;
    setBusy(true);
    try {
      const supabase = await getBrowserClient();
      const { error } = await supabase.rpc("review_conversation_report", {
        p_report_id: reportId,
        p_status: status,
      });
      if (error) throw error;
      toast("success", tx("Report updated."));
      router.refresh();
    } catch (err) {
      toast("error", dbErrorMessage(err as { code?: string; message?: string }, lang));
      setBusy(false);
    }
  };

  return (
    <span className="flex shrink-0 gap-1.5 print:hidden">
      <button
        type="button"
        disabled={busy}
        onClick={() => review("resolved")}
        className="btn-outline min-h-11 px-2.5 text-xs"
        aria-label={tx("Mark report resolved")}
      >
        <Check size={13} aria-hidden />
        {tx("Resolved")}
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => review("dismissed")}
        className="btn-outline min-h-11 px-2.5 text-xs"
        aria-label={tx("Dismiss report")}
      >
        <X size={13} aria-hidden />
        {tx("Dismiss")}
      </button>
    </span>
  );
}
