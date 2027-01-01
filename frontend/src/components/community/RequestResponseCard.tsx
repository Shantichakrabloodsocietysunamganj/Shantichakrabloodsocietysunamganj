"use client";

// =============================================================
//  "I can help" response for a blood request.
//  Writes only through submit_blood_request_response() — the donor's
//  phone is never read or shown; the requester/staff are notified
//  by the database trigger, and contact stays on the audited
//  request-contact flow.
// =============================================================

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { HeartHandshake, Loader2, RotateCcw, Send } from "lucide-react";
import { requestResponseStatusLabel, type RequestResponseStatus } from "@/lib/community";
import { useTr } from "@/lib/useLang";
import { dbErrorMessage } from "@/lib/dbError";
import { getBrowserClient } from "@/lib/supabase/lazy";
import { useToast } from "@/components/Toast";
import { Card } from "@/components/ui/Card";

export default function RequestResponseCard({
  requestId,
  currentUserId,
  isOwnRequest,
  isOpen,
  existingStatus = null,
  existingResponseId = null,
}: {
  requestId: string;
  currentUserId: string | null;
  isOwnRequest: boolean;
  isOpen: boolean;
  /** The viewer's own earlier response, when the server found one. */
  existingStatus?: RequestResponseStatus | null;
  existingResponseId?: string | null;
}) {
  const { t: tx, lang } = useTr();
  const toast = useToast();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [reactivated, setReactivated] = useState(false);

  const respondAgain = async () => {
    if (busy || !existingResponseId) return;
    setBusy(true);
    try {
      const supabase = await getBrowserClient();
      const { error } = await supabase.rpc("update_blood_request_response_status", {
        p_response_id: existingResponseId,
        p_status: "interested",
      });
      if (error) throw error;
      setReactivated(true);
      toast("success", tx("Your response has been sent."));
    } catch (err) {
      toast("error", dbErrorMessage(err as { code?: string; message?: string }, lang));
    } finally {
      setBusy(false);
    }
  };

  if (!isOpen) return null;

  if (isOwnRequest) {
    return (
      <Card className="mt-5 p-4">
        <p className="text-sm leading-6 text-ink-2">
          {tx("Donor responses are listed below — confirm or decline each one here. Phone numbers stay private.")}
        </p>
      </Card>
    );
  }

  // The viewer already responded earlier: show that state (and a way
  // back from withdrawn) instead of a form that would collide with
  // the one-response-per-request rule.
  if (existingStatus && !reactivated) {
    if (existingStatus === "withdrawn") {
      return (
        <Card className="mt-5 p-4">
          <p className="text-sm leading-6 text-ink-2">
            {tx("You withdrew your response. You can respond again if you are still willing to help.")}
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => void respondAgain()}
            className="btn-blood mt-3 min-h-11"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <RotateCcw className="h-4 w-4" aria-hidden="true" />}
            {tx("Respond again")}
          </button>
        </Card>
      );
    }
    return (
      <Card className="mt-5 p-4">
        <p role="status" className="font-semibold text-ink">{tx("You have responded to this request.")}</p>
        <p className="mt-1 text-sm leading-6 text-ink-2">
          {tx("Response status")}: {requestResponseStatusLabel(existingStatus, lang)}
        </p>
        <p className="mt-1 text-sm leading-6 text-ink-2">
          {tx("The requester and the society team are notified. Please confirm suitability with the hospital or blood bank before donating.")}
        </p>
      </Card>
    );
  }

  if (!currentUserId) {
    return (
      <Card className="mt-5 flex flex-wrap items-center gap-3 p-4">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-blood-50 text-blood dark:bg-blood-950/60" aria-hidden="true">
          <HeartHandshake className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-ink">{tx("Can you donate for this request?")}</p>
          <p className="text-sm text-ink-2">{tx("Log in to respond. Your phone number is never shown on this page.")}</p>
        </div>
        <Link href={`/login?next=${encodeURIComponent(`/requests/${requestId}`)}`} className="btn-blood min-h-11">
          {tx("Log in to respond")}
        </Link>
      </Card>
    );
  }

  if (done) {
    return (
      <Card className="mt-5 p-4" >
        <p role="status" className="font-semibold text-ink">{tx("Thank you — your response has been sent.")}</p>
        <p className="mt-1 text-sm leading-6 text-ink-2">
          {tx("The requester and the society team are notified. Please confirm suitability with the hospital or blood bank before donating.")}
        </p>
      </Card>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const supabase = await getBrowserClient();
      const { error } = await supabase.rpc("submit_blood_request_response", {
        p_request_id: requestId,
        p_message: message.trim() || null,
      });
      if (error) throw error;
      setDone(true);
      toast("success", tx("Your response has been sent."));
    } catch (err) {
      toast("error", dbErrorMessage(err as { code?: string; message?: string }, lang));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card as="form" onSubmit={submit} className="mt-5 p-4">
      <div className="flex items-center gap-2.5">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-blood-50 text-blood dark:bg-blood-950/60" aria-hidden="true">
          <HeartHandshake className="h-5 w-5" />
        </span>
        <div>
          <h2 className="font-semibold text-ink">{tx("Can you donate for this request?")}</h2>
          <p className="text-sm text-ink-2">{tx("Your response notifies the requester without showing your phone number.")}</p>
        </div>
      </div>
      <label className="label mt-3" htmlFor="request-response-message">
        {tx("Short note to the requester (optional)")}
      </label>
      <textarea
        id="request-response-message"
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        rows={2}
        maxLength={500}
        placeholder={tx("For example: I am O+ and can reach the hospital by evening.")}
        className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-base text-ink outline-none focus:border-brand-400"
      />
      <button type="submit" disabled={busy} className="btn-blood mt-3 min-h-11">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Send className="h-4 w-4" aria-hidden="true" />}
        {busy ? tx("Sending…") : tx("I can help — respond")}
      </button>
      <p className="mt-2 text-xs leading-5 text-ink-3">
        {tx("Final compatibility and eligibility are confirmed by the hospital or blood bank.")}
      </p>
    </Card>
  );
}
