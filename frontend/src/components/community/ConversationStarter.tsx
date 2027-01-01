"use client";

// =============================================================
//  Starts (or reopens) the private, request-linked conversation
//  with a donor/requester and navigates to the thread. Messaging
//  unlocks only after the donor responded (enforced in SQL);
//  phone numbers cannot be shared inside messages.
// =============================================================

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, MessageCircle } from "lucide-react";
import { useTr } from "@/lib/useLang";
import { dbErrorMessage } from "@/lib/dbError";
import { getBrowserClient } from "@/lib/supabase/lazy";
import { useToast } from "@/components/Toast";

export default function ConversationStarter({
  requestId,
  donorUserId,
  className,
}: {
  requestId: string;
  /** Set when the requester messages a specific donor; null when a donor messages the requester. */
  donorUserId?: string | null;
  className?: string;
}) {
  const { t: tx, lang } = useTr();
  const toast = useToast();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const start = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const supabase = await getBrowserClient();
      const { data, error } = await supabase.rpc("get_or_create_conversation", {
        p_request_id: requestId,
        p_donor_user_id: donorUserId ?? null,
      });
      if (error) throw error;
      if (typeof data !== "string" || !data) {
        throw new Error("Conversation could not be opened.");
      }
      router.push(`/messages/${data}`);
    } catch (err) {
      toast("error", dbErrorMessage(err as { code?: string; message?: string }, lang));
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={start}
      disabled={busy}
      className={className ?? "btn-outline min-h-11 shrink-0 px-3 text-xs"}
    >
      {busy ? (
        <Loader2 size={14} className="animate-spin" aria-hidden />
      ) : (
        <MessageCircle size={14} aria-hidden />
      )}
      {tx("Message")}
    </button>
  );
}
