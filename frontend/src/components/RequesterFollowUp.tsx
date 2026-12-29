"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, Clock3, Droplets, X } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/lazy";
import {
  forgetOwnedBloodRequest,
  getOwnedBloodRequests,
  postponeOwnedBloodRequest,
  type OwnedBloodRequest,
} from "@/lib/requestOwnership";
import { useToast } from "@/components/Toast";
import { useLang } from "@/lib/useLang";
import { useFocusTrap } from "@/components/ui/useFocusTrap";
import { tr } from "@/lib/i18n";

/** Only appears in the browser that originally posted the request. */
export default function RequesterFollowUp() {
  const lang = useLang();
  const en = lang === "en";
  const toast = useToast();
  const [request, setRequest] = useState<OwnedBloodRequest | null>(null);
  const [busy, setBusy] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  const dismiss = useCallback(() => {
    if (!request) return;
    postponeOwnedBloodRequest(request.id, 6);
    setRequest(null);
  }, [request]);

  // ডায়ালগ খোলা থাকলে Tab ভেতরে আটকে থাকে, Esc-এ বন্ধ হয়, বন্ধ হলে ফোকাস ফেরে
  useFocusTrap({
    active: Boolean(request),
    containerRef: panelRef,
    onEscape: dismiss,
  });

  const check = useCallback(async () => {
    const supabase = await getBrowserClient();
    if (request || document.hidden) return;
    const due = getOwnedBloodRequests().filter(
      (item) => new Date(item.nextPromptAt).getTime() <= Date.now(),
    );
    if (!due.length) return;

    // Read only from the safe public view — anon can no longer read the
    // base table, and status is public info anyway.
    const { data, error } = await supabase
      .from("public_blood_requests")
      .select("id,status")
      .in(
        "id",
        due.map((item) => item.id),
      );
    if (error) return;

    const statuses = new Map(
      (data ?? []).map((row: { id: string; status: string }) => [
        row.id,
        row.status,
      ]),
    );
    for (const item of due) {
      const status = statuses.get(item.id);
      if (!status || status === "completed" || status === "cancelled") {
        forgetOwnedBloodRequest(item.id);
        continue;
      }
      if (status === "pending" || status === "approved") {
        setRequest(item);
        break;
      }
    }
  }, [request]);

  useEffect(() => {
    check();
    const timer = window.setInterval(check, 60_000);
    const onVisible = () => {
      if (!document.hidden) check();
    };
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [check]);

  const respond = async (received: boolean) => {
    const supabase = await getBrowserClient();
    if (!request) return;
    setBusy(true);
    const { error } = await supabase.rpc("respond_to_blood_request", {
      p_request_id: request.id,
      p_token: request.token,
      p_received: received,
    });
    setBusy(false);

    if (error) {
      toast(
        "error",
        tr("Could not update the request. Please try again.", lang),
      );
      return;
    }

    if (received) {
      forgetOwnedBloodRequest(request.id);
      toast(
        "success",
        tr("Thank you. The request is now marked fulfilled.", lang),
      );
    } else {
      postponeOwnedBloodRequest(request.id, 24);
      toast(
        "info",
        tr("The request will stay live. We will ask again tomorrow.", lang),
      );
    }
    setRequest(null);
  };

  if (!request) return null;

  return (
    <div className="fixed inset-0 z-sheet flex items-end justify-center bg-zinc-950/45 p-4 sm:items-center">
      <div
        ref={panelRef}
        tabIndex={-1}
        className="animate-fade-up w-full max-w-md overflow-hidden rounded-2xl border border-white/20 bg-surface shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="request-follow-up-title"
        aria-describedby="request-follow-up-desc"
      >
        <div className="relative bg-gradient-to-br from-blood-600 to-brand-700 px-6 pb-7 pt-6 text-white">
          <button
            type="button"
            onClick={dismiss}
            className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
            aria-label={tr("Remind me later", lang)}
          >
            <X className="h-5 w-5" />
          </button>
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-surface">
            <Droplets className="h-7 w-7" />
          </span>
          <h2
            id="request-follow-up-title"
            className="mt-4 font-display text-2xl font-extrabold"
          >
            {tr("Did you receive blood?", lang)}
          </h2>
          <p id="request-follow-up-desc" className="mt-2 text-sm leading-relaxed text-white/80">
            {en
              ? `${request.patientName}'s ${request.bloodGroup} blood request was posted from this device.`
              : `এই ফোন থেকে ${request.patientName}-এর জন্য ${request.bloodGroup} রক্তের অনুরোধ করা হয়েছিল।`}
          </p>
        </div>

        <div className="space-y-3 p-5 sm:p-6">
          <button
            type="button"
            disabled={busy}
            onClick={() => respond(true)}
            className="btn-primary btn-sm w-full !justify-start bg-success-600"
          >
            <CheckCircle2 className="h-5 w-5" />
            <span className="text-left">
              <span className="block font-bold">
                {tr("Yes, we received blood", lang)}
              </span>
              <span className="block text-xs font-normal text-white/75">
                {tr("Mark this request as fulfilled", lang)}
              </span>
            </span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => respond(false)}
            className="btn-outline btn-sm w-full !justify-start"
          >
            <Clock3 className="h-5 w-5 text-blood" />
            <span className="text-left">
              <span className="block font-bold">
                {tr("No, still looking", lang)}
              </span>
              <span className="block text-xs font-normal text-ink-3">
                {tr("Keep the request live and ask tomorrow", lang)}
              </span>
            </span>
          </button>
          <p className="px-2 pt-1 text-center text-xs leading-relaxed text-ink-3">
            {tr(
              "This notice is visible only on the browser used to post the request.",
              lang,
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
