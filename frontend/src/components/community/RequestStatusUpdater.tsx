"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { getBrowserClient } from "@/lib/supabase/lazy";
import { ownerNextStatuses } from "@/lib/community";
import { dbErrorMessage } from "@/lib/dbError";
import { useTr } from "@/lib/useLang";

const MARK_KEYS: Record<string, string> = {
  pending: "Mark pending",
  approved: "Mark approved",
  responding: "Mark responding",
  arranged: "Mark arranged",
  completed: "Mark completed",
  cancelled: "Mark cancelled",
  expired: "Mark expired",
};

/**
 * Owner/staff status controls (phase22). The RPC re-checks ownership
 * and allowed transitions server-side; this UI only offers the same
 * transitions the RPC permits for the current viewer.
 */
export default function RequestStatusUpdater({
  requestId,
  status,
  isStaff,
}: {
  requestId: string;
  status: string;
  isStaff: boolean;
}) {
  const { t: tx, lang } = useTr();
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const options = ownerNextStatuses(status, isStaff);

  if (options.length === 0) return null;

  const apply = async (next: string) => {
    setBusy(next);
    setError(null);
    setDone(false);
    try {
      const supabase = await getBrowserClient();
      const { error: rpcError } = await supabase.rpc("update_my_blood_request_status", {
        p_request_id: requestId,
        p_status: next,
      });
      if (rpcError) throw rpcError;
      setDone(true);
      router.refresh();
    } catch (err) {
      setError(dbErrorMessage(err as { code?: string; message?: string }, lang));
    } finally {
      setBusy(null);
    }
  };

  return (
    <section
      aria-label={tx("Update request status")}
      className="mt-5 rounded-2xl border border-line bg-surface-2 p-4"
    >
      <h2 className="font-semibold text-ink">{tx("Update request status")}</h2>
      <p className="mt-1 text-xs leading-5 text-ink-3">
        {isStaff
          ? tx("Staff correction: changing the status also notifies matching donors again when a request is marked approved.")
          : tx("Only you (the requester) can move this request forward here. Donors who responded will see the updated status.")}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {options.map((next) => (
          <button
            key={next}
            type="button"
            disabled={busy !== null}
            onClick={() => void apply(next)}
            className="btn-outline min-h-11 disabled:opacity-60"
          >
            {busy === next ? tx("Updating…") : tx(MARK_KEYS[next] ?? next)}
          </button>
        ))}
      </div>
      {done && (
        <p role="status" className="mt-2 text-sm font-medium text-success-600 dark:text-success-400">
          {tx("Status updated")}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-blood">
          {error}
        </p>
      )}
    </section>
  );
}
