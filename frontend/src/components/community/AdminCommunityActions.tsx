"use client";

// Staff actions for /admin/community. Each button writes through the
// validated RPCs/policies in phase19 — the database re-checks staff
// status on every call.

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Clock3, X } from "lucide-react";
import { useTr } from "@/lib/useLang";
import { dbErrorMessage } from "@/lib/dbError";
import { getBrowserClient } from "@/lib/supabase/lazy";
import { useToast } from "@/components/Toast";
import { useConfirm } from "@/components/ui/ConfirmDialog";

export function DonationReviewButtons({ donationId }: { donationId: string }) {
  const { t: tx, lang } = useTr();
  const toast = useToast();
  const confirmAction = useConfirm();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  const review = async (status: "verified" | "rejected") => {
    if (busy) return;
    if (
      !(await confirmAction({
        title: status === "verified" ? tx("Verify this donation record?") : tx("Reject this donation record?"),
        confirmLabel: status === "verified" ? tx("Verify") : tx("Reject"),
        tone: status === "verified" ? "default" : "danger",
      }))
    ) {
      return;
    }
    setBusy(true);
    try {
      const supabase = await getBrowserClient();
      const { error } = await supabase.rpc("review_donation_record", {
        p_donation_id: donationId,
        p_verification_status: status,
      });
      if (error) throw error;
      setDone(status);
      toast("success", status === "verified" ? tx("Donation record verified.") : tx("Donation record rejected."));
      router.refresh();
    } catch (err) {
      toast("error", dbErrorMessage(err as { code?: string; message?: string }, lang));
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <span className="inline-flex items-center gap-1 text-sm font-bold text-emerald-700">
        <Check className="h-4 w-4" aria-hidden="true" />
        {done === "verified" ? tx("Verified") : tx("Not verified")}
      </span>
    );
  }

  return (
    <span className="flex flex-wrap gap-2">
      <button type="button" disabled={busy} onClick={() => void review("verified")} className="btn-primary btn-sm min-h-11">
        <Check className="h-4 w-4" aria-hidden="true" />
        {tx("Verify")}
      </button>
      <button type="button" disabled={busy} onClick={() => void review("rejected")} className="btn-outline btn-sm min-h-11 text-blood">
        <X className="h-4 w-4" aria-hidden="true" />
        {tx("Reject")}
      </button>
    </span>
  );
}

export function ReportReviewButtons({ reportId }: { reportId: string }) {
  const { t: tx, lang } = useTr();
  const toast = useToast();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const settle = async (status: "resolved" | "dismissed") => {
    if (busy) return;
    setBusy(true);
    try {
      const supabase = await getBrowserClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const { error } = await supabase
        .from("post_reports")
        .update({ status, reviewed_by: user?.id ?? null, reviewed_at: new Date().toISOString() })
        .eq("id", reportId);
      if (error) throw error;
      setDone(true);
      toast("success", tx("Report updated."));
      router.refresh();
    } catch (err) {
      toast("error", dbErrorMessage(err as { code?: string; message?: string }, lang));
    } finally {
      setBusy(false);
    }
  };

  if (done) return <span className="text-sm font-bold text-emerald-700">{tx("Reviewed")}</span>;

  return (
    <span className="flex flex-wrap gap-2">
      <button type="button" disabled={busy} onClick={() => void settle("resolved")} className="btn-primary btn-sm min-h-11">
        {tx("Mark resolved")}
      </button>
      <button type="button" disabled={busy} onClick={() => void settle("dismissed")} className="btn-outline btn-sm min-h-11">
        {tx("Dismiss")}
      </button>
    </span>
  );
}

export function ExpireStaleRequestsButton() {
  const { t: tx, lang } = useTr();
  const toast = useToast();
  const confirmAction = useConfirm();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const run = async () => {
    if (busy) return;
    if (
      !(await confirmAction({
        title: tx("Expire past-due blood requests?"),
        description: tx("Open requests whose needed date has passed will be marked expired."),
        confirmLabel: tx("Expire them"),
        tone: "danger",
      }))
    ) {
      return;
    }
    setBusy(true);
    try {
      const supabase = await getBrowserClient();
      const { data, error } = await supabase.rpc("expire_stale_blood_requests");
      if (error) throw error;
      toast("success", `${tx("Expired requests:")} ${String(data ?? 0)}`);
      router.refresh();
    } catch (err) {
      toast("error", dbErrorMessage(err as { code?: string; message?: string }, lang));
    } finally {
      setBusy(false);
    }
  };

  return (
    <button type="button" disabled={busy} onClick={() => void run()} className="btn-outline min-h-11">
      <Clock3 className="h-4 w-4" aria-hidden="true" />
      {tx("Expire past-due requests")}
    </button>
  );
}
