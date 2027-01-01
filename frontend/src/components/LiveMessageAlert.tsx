"use client";

// =====================================================================
// LiveMessageAlert — a gentle pop-up when a new private message
// arrives anywhere on the site (phase25).
//
// Privacy: polling only, via the participant-only
// get_my_conversations() RPC — the same safe pattern as
// LiveRequestAlert (no raw-table Realtime subscriptions). Signed-out
// visitors are never polled, and the card is suppressed while the
// user is already reading messages.
// =====================================================================

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageCircle, X } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/lazy";
import { useTr } from "@/lib/useLang";
import { Avatar } from "@/components/ui/Avatar";
import {
  AI_LAUNCHER_SLOT,
  floatingSlot,
  useCookieBannerVisible,
} from "@/components/ui/useCookieBanner";
import type { MyConversation } from "@/lib/community";

const DISMISS_MS = 14000;
const POLL_MS = 30000;
const FRESH_MS = 2 * 60 * 1000;

function beep() {
  try {
    const Ctx =
      (
        window as unknown as {
          AudioContext?: typeof AudioContext;
          webkitAudioContext?: typeof AudioContext;
        }
      ).AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.setValueAtTime(1180, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.06, ctx.currentTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.3);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.32);
  } catch {
    /* sound is optional */
  }
}

export default function LiveMessageAlert() {
  const { t: tx } = useTr();
  const pathname = usePathname();
  const cookieBanner = useCookieBannerVisible();
  const pathnameRef = useRef(pathname);
  pathnameRef.current = pathname;
  const [item, setItem] = useState<MyConversation | null>(null);

  useEffect(() => {
    let cancelled = false;
    let hideTimer: ReturnType<typeof setTimeout> | undefined;
    let interval: ReturnType<typeof setInterval> | undefined;
    const known = new Map<string, string | null>();
    let seeded = false;

    const check = async () => {
      const supabase = await getBrowserClient();
      const { data, error } = await supabase.rpc("get_my_conversations", {});
      if (cancelled || error || !Array.isArray(data)) return;
      const rows = data as MyConversation[];

      if (!seeded) {
        rows.forEach((c) => known.set(c.id, c.last_message_at));
        seeded = true;
        return;
      }

      for (const c of rows) {
        const prev = known.get(c.id);
        const isNew =
          !known.has(c.id) || (prev ?? "") !== (c.last_message_at ?? "");
        known.set(c.id, c.last_message_at);
        if (!isNew || c.unread_count <= 0 || !c.last_message_at) continue;
        if (Date.now() - new Date(c.last_message_at).getTime() > FRESH_MS) continue;
        const path = pathnameRef.current ?? "";
        if (path === "/messages" || path.startsWith("/messages/")) continue;
        setItem(c);
        beep();
        clearTimeout(hideTimer);
        hideTimer = setTimeout(() => setItem(null), DISMISS_MS);
        break;
      }
    };

    (async () => {
      const supabase = await getBrowserClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (cancelled || !user) return;
      void check();
      interval = setInterval(() => {
        if (typeof document !== "undefined" && document.hidden) return;
        void check();
      }, POLL_MS);
    })();

    return () => {
      cancelled = true;
      if (interval) clearInterval(interval);
      clearTimeout(hideTimer);
    };
  }, []);

  if (!item) return null;

  return (
    <div
      className={`fixed right-6 z-banner w-[min(20rem,calc(100vw-2rem))] animate-panel-in ${floatingSlot(AI_LAUNCHER_SLOT, cookieBanner)}`}
    >
      <div className="overflow-hidden rounded-2xl border border-brand-100 bg-surface shadow-2xl dark:border-brand-500/30">
        <div className="flex items-center justify-between bg-gradient-to-r from-brand-600 to-brand-500 px-4 py-2">
          <p className="flex items-center gap-1.5 text-sm font-bold text-white">
            <MessageCircle size={16} aria-hidden="true" />
            {tx("New message")}
          </p>
          <button
            type="button"
            onClick={() => setItem(null)}
            aria-label={tx("Dismiss")}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-white/90 transition hover:bg-white/15"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <div className="px-4 py-3">
          <p className="flex items-center gap-2 text-sm text-ink">
            <Avatar src={item.other_avatar_url} name={item.other_name ?? "?"} size="sm" />
            <span className="min-w-0">
              <span className="font-semibold">{item.other_name ?? tx("Member")}</span>{" "}
              <span className="text-ink-2">{tx("sent you a message")}</span>
            </span>
          </p>
          {item.last_message_body && (
            <p className="mt-1.5 truncate text-sm text-ink-2">{item.last_message_body}</p>
          )}
          <Link
            href={`/messages/${item.id}`}
            onClick={() => setItem(null)}
            className="btn-blood mt-3 min-h-11 w-full"
          >
            {tx("View conversation")}
          </Link>
        </div>
      </div>
    </div>
  );
}
