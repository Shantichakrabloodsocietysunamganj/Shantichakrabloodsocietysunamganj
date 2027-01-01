"use client";

// =============================================================
//  Responses received on a blood request (phase20).
//  The request owner / staff see every offer and can move each one
//  to contact-requested / confirmed / declined; a responder sees
//  only their own offer and can withdraw or re-activate it. All
//  writes go through update_blood_request_response_status() and all
//  reads are phone-free — contact stays on the audited flow.
// =============================================================

import { useState } from "react";
import Link from "next/link";
import { BadgeCheck, Check, Loader2, PhoneCall, Undo2, X } from "lucide-react";
import { useTr } from "@/lib/useLang";
import { dbErrorMessage } from "@/lib/dbError";
import { getBrowserClient } from "@/lib/supabase/lazy";
import { useToast } from "@/components/Toast";
import { Card } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Avatar";
import BloodGroupBadge from "@/components/BloodGroupBadge";
import ConversationStarter from "@/components/community/ConversationStarter";
import { fmtDate } from "@/lib/format";
import {
  requestResponseStatusLabel,
  type RequestResponseLite,
  type RequestResponseStatus,
} from "@/lib/community";

export default function RequestResponsesPanel({
  requestId,
  responses,
  canManage,
}: {
  requestId: string;
  responses: RequestResponseLite[];
  /** Request owner or staff: may manage everyone's responses. */
  canManage: boolean;
}) {
  const { t: tx, lang } = useTr();
  const toast = useToast();
  const [items, setItems] = useState<RequestResponseLite[]>(responses);
  const [busyId, setBusyId] = useState<string | null>(null);

  const setStatus = async (id: string, status: RequestResponseStatus) => {
    if (busyId) return;
    setBusyId(id);
    try {
      const supabase = await getBrowserClient();
      const { error } = await supabase.rpc("update_blood_request_response_status", {
        p_response_id: id,
        p_status: status,
      });
      if (error) throw error;
      setItems((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
      toast("success", tx("Response status updated"));
    } catch (err) {
      toast("error", dbErrorMessage(err as { code?: string; message?: string }, lang));
    } finally {
      setBusyId(null);
    }
  };

  if (items.length === 0) {
    if (!canManage) return null;
    return (
      <Card className="mt-5 p-4">
        <h2 className="font-semibold text-ink">{tx("People who offered to help")}</h2>
        <p className="mt-1 text-sm leading-6 text-ink-2">{tx("No donor responses yet")}</p>
        <p className="mt-1 text-sm leading-6 text-ink-2">
          {tx("Share this request in the blood community — responses will appear here. Phone numbers are never shown here.")}
        </p>
        <Link href={`/community?request=${requestId}`} className="btn-outline mt-3 min-h-11">
          {tx("Share in the blood community")}
        </Link>
      </Card>
    );
  }

  return (
    <Card className="mt-5 p-4">
      <h2 className="font-semibold text-ink">
        {canManage ? tx("People who offered to help") : tx("Your response to this request")}
      </h2>
      <ul className="mt-3 space-y-3">
        {items.map((r) => {
          const busy = busyId === r.id;
          const showManagerActions =
            canManage && !r.is_mine && r.status !== "withdrawn" && r.status !== "declined";
          return (
            <li key={r.id} className="rounded-xl bg-surface-2 p-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <Avatar name={r.responder_name ?? ""} src={r.responder_avatar_url} size="md" />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-ink">
                    <span className="break-words">{r.responder_name ?? tx("Community member")}</span>
                    {r.responder_is_verified_donor && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-brand">
                        <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                        {tx("Verified donor")}
                      </span>
                    )}
                  </p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-ink-3">
                    <span>{fmtDate(r.created_at, lang)}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {tx("Response status")}: {requestResponseStatusLabel(r.status, lang)}
                    </span>
                  </p>
                </div>
                {r.responder_blood_group && (
                  <BloodGroupBadge group={r.responder_blood_group} size="sm" />
                )}
              </div>

              {r.message && (
                <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-ink-2">
                  {r.message}
                </p>
              )}

              {showManagerActions && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <ConversationStarter requestId={requestId} donorUserId={r.donor_user_id} />
                  {r.status !== "contact_requested" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void setStatus(r.id, "contact_requested")}
                      className="btn-outline min-h-11"
                    >
                      {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <PhoneCall className="h-4 w-4" aria-hidden="true" />}
                      {tx("Mark contact requested")}
                    </button>
                  )}
                  {r.status !== "confirmed" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void setStatus(r.id, "confirmed")}
                      className="btn-primary min-h-11"
                    >
                      {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Check className="h-4 w-4" aria-hidden="true" />}
                      {tx("Confirm help")}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void setStatus(r.id, "declined")}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-blood transition hover:bg-blood-50 dark:hover:bg-blood-950/60"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                    {tx("Decline this response")}
                  </button>
                </div>
              )}

              {r.is_mine && r.status !== "withdrawn" && r.status !== "declined" && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <ConversationStarter requestId={requestId} donorUserId={null} />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void setStatus(r.id, "withdrawn")}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-blood transition hover:bg-blood-50 dark:hover:bg-blood-950/60"
                  >
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Undo2 className="h-4 w-4" aria-hidden="true" />}
                    {tx("Withdraw my response")}
                  </button>
                </div>
              )}

              {r.is_mine && r.status === "withdrawn" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void setStatus(r.id, "interested")}
                  className="btn-primary mt-3 min-h-11"
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Check className="h-4 w-4" aria-hidden="true" />}
                  {tx("Respond again")}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
