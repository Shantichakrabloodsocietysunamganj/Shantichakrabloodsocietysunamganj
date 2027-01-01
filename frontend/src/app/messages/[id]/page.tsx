"use client";

// =============================================================
//  One private conversation thread (phase23).
//  get_conversation_thread() marks incoming messages read and
//  returns request context without any phone numbers. Sending,
//  reporting and blocking all go through security-definer RPCs.
// =============================================================

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Ban, Flag, Loader2, Send } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/lazy";
import { dbErrorMessage } from "@/lib/dbError";
import { GridSkeleton } from "@/components/ui/Skeleton";
import { Card } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Avatar";
import { useTr } from "@/lib/useLang";
import { useToast } from "@/components/Toast";
import { fmtDate } from "@/lib/format";
import {
  REPORT_REASONS,
  type ConversationThreadData,
  type ReportReason,
} from "@/lib/community";

export default function ConversationThreadPage() {
  const { t: tx, lang } = useTr();
  const toast = useToast();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const conversationId = params.id;

  const [loading, setLoading] = useState(true);
  const [thread, setThread] = useState<ConversationThreadData | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [reportFor, setReportFor] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState<ReportReason>("spam");
  const [busy, setBusy] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef(false);
  const prevCountRef = useRef(0);

  const load = useCallback(async (silent = false) => {
    const supabase = await getBrowserClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push(`/login?next=${encodeURIComponent(`/messages/${conversationId}`)}`);
      return;
    }
    const { data, error } = await supabase.rpc("get_conversation_thread", {
      p_conversation_id: conversationId,
    });
    if (!error && data && typeof data === "object") {
      setThread(data as ConversationThreadData);
    } else if (error && !silent) {
      toast("error", dbErrorMessage(error as { code?: string; message?: string }, lang));
      router.push("/messages");
    }
    setLoading(false);
  }, [conversationId, router, toast, lang]);

  useEffect(() => {
    void load();
  }, [load]);

  // Gentle live refresh: poll only while the tab is visible, and
  // keep the view pinned to the newest message only when the
  // reader was already near the bottom.
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      stickRef.current =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 240;
      void load(true);
    }, 15000);
    return () => window.clearInterval(timer);
  }, [load]);

  const messageCount = thread?.messages.length ?? 0;
  useEffect(() => {
    if (messageCount > prevCountRef.current && stickRef.current) {
      bottomRef.current?.scrollIntoView({ block: "end" });
    }
    prevCountRef.current = messageCount;
  }, [messageCount]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    try {
      const supabase = await getBrowserClient();
      const { error } = await supabase.rpc("send_conversation_message", {
        p_conversation_id: conversationId,
        p_body: body,
      });
      if (error) throw error;
      setDraft("");
      stickRef.current = true;
      await load();
    } catch (err) {
      toast("error", dbErrorMessage(err as { code?: string; message?: string }, lang));
    } finally {
      setSending(false);
    }
  };

  const submitReport = async (messageId: string) => {
    if (busy) return;
    setBusy(true);
    try {
      const supabase = await getBrowserClient();
      const { error } = await supabase.rpc("report_conversation_message", {
        p_message_id: messageId,
        p_reason: reportReason,
        p_details: null,
      });
      if (error) throw error;
      toast("success", tx("Report submitted. Our team will review it."));
      setReportFor(null);
    } catch (err) {
      toast("error", dbErrorMessage(err as { code?: string; message?: string }, lang));
    } finally {
      setBusy(false);
    }
  };

  const blockOther = async () => {
    const otherId = thread?.conversation.other_user_id;
    if (!otherId || busy) return;
    setBusy(true);
    try {
      const supabase = await getBrowserClient();
      const { error } = await supabase.rpc("block_user", {
        p_user_id: otherId,
        p_reason: null,
      });
      if (error) throw error;
      toast("success", tx("User blocked. This conversation is now closed."));
      router.push("/messages");
    } catch (err) {
      toast("error", dbErrorMessage(err as { code?: string; message?: string }, lang));
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="container-page py-10">
        <GridSkeleton />
      </div>
    );
  }

  if (!thread) {
    return (
      <div className="container-page py-10">
        <Card className="p-6 text-center">
          <p className="text-sm text-ink-2">{tx("This conversation is not available.")}</p>
          <Link href="/messages" className="btn-blood mt-4 min-h-11">
            {tx("Back to messages")}
          </Link>
        </Card>
      </div>
    );
  }

  const conv = thread.conversation;
  const closed = conv.status !== "open";

  return (
    <div className="container-page py-10">
      <div className="mx-auto max-w-2xl">
        <Card className="p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-3 border-b border-brand-100 pb-3">
            <Avatar src={conv.other_avatar_url} name={conv.other_name ?? "?"} size="md" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-ink">{conv.other_name ?? tx("Member")}</p>
              <p className="truncate text-xs text-ink-3">
                {conv.hospital ?? ""} · {conv.upazila ?? ""} · {conv.district ?? ""}
              </p>
            </div>
            <Link href={`/requests/${conv.request_id}`} className="btn-outline min-h-11 px-3 text-xs">
              {tx("View request")}
            </Link>
            {!closed && (
              <button
                type="button"
                onClick={blockOther}
                disabled={busy}
                className="btn-outline min-h-11 px-3 text-xs"
              >
                <Ban size={14} aria-hidden />
                {tx("Block")}
              </button>
            )}
          </div>

          {closed && (
            <p className="mt-3 rounded-xl bg-surface-2 px-3 py-2 text-xs text-ink-2">
              {tx("This conversation is closed.")}
            </p>
          )}

          <div className="mt-4 space-y-2.5" aria-label={tx("Conversation messages")}>
            {thread.messages.length === 0 ? (
              <p className="py-4 text-center text-sm text-ink-2">
                {tx("No messages yet. Say hello — please keep phone numbers off this chat.")}
              </p>
            ) : (
              thread.messages.map((m) => (
                <div key={m.id} className={m.is_mine ? "flex justify-end" : "flex justify-start"}>
                  <div
                    className={
                      m.is_mine
                        ? "max-w-[85%] rounded-2xl rounded-br-md bg-brand px-3.5 py-2.5 text-sm text-white"
                        : "max-w-[85%] rounded-2xl rounded-bl-md bg-surface-2 px-3.5 py-2.5 text-sm text-ink"
                    }
                  >
                    <p className="break-words">{m.body}</p>
                    <p
                      className={
                        m.is_mine
                          ? "mt-1 text-[11px] text-white/80"
                          : "mt-1 text-[11px] text-ink-3"
                      }
                    >
                      {fmtDate(m.created_at, lang)}
                      {m.is_mine && m.read_at ? ` · ${tx("Seen")}` : ""}
                    </p>
                    {!m.is_mine && !closed && (
                      <div className="mt-1.5">
                        {reportFor === m.id ? (
                          <span className="flex flex-wrap items-center gap-1.5">
                            <select
                              aria-label={tx("Report reason")}
                              value={reportReason}
                              onChange={(e) => setReportReason(e.target.value as ReportReason)}
                              className="min-h-11 rounded-lg border border-brand-200 bg-surface px-2 text-xs text-ink"
                            >
                              {REPORT_REASONS.map((r) => (
                                <option key={r.value} value={r.value}>
                                  {lang === "en" ? r.en : r.bn}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => submitReport(m.id)}
                              className="btn-outline min-h-11 px-2.5 text-xs"
                            >
                              {tx("Send report")}
                            </button>
                            <button
                              type="button"
                              onClick={() => setReportFor(null)}
                              className="btn-ghost min-h-11 px-2.5 text-xs"
                            >
                              {tx("Cancel")}
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setReportFor(m.id)}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-3 underline-offset-2 hover:underline"
                          >
                            <Flag size={11} aria-hidden />
                            {tx("Report")}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <div ref={bottomRef} />
          {!closed && (
            <form onSubmit={send} className="mt-4 flex items-end gap-2 border-t border-brand-100 pt-3">
              <label className="sr-only" htmlFor="message-draft">
                {tx("Message")}
              </label>
              <textarea
                id="message-draft"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                rows={2}
                maxLength={1000}
                placeholder={tx("Write a message… phone numbers cannot be shared here")}
                className="min-h-11 flex-1 resize-none rounded-xl border border-brand-200 bg-surface px-3 py-2.5 text-sm text-ink"
              />
              <button
                type="submit"
                disabled={sending || !draft.trim()}
                className="btn-blood min-h-11 shrink-0 px-4"
              >
                {sending ? (
                  <Loader2 size={16} className="animate-spin" aria-hidden />
                ) : (
                  <Send size={16} aria-hidden />
                )}
                <span className="sr-only sm:not-sr-only">{tx("Send")}</span>
              </button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
