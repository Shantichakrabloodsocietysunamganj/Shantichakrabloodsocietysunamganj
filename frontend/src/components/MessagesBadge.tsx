"use client";

// =============================================================
//  Nav entry for private conversations (phase24): shows the total
//  unread count from get_my_conversations() and polls gently so
//  the badge stays fresh without realtime subscriptions.
// =============================================================

import { useEffect, useState } from "react";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/lazy";
import { useTr } from "@/lib/useLang";

export default function MessagesBadge() {
  const { t: tx, lang } = useTr();
  const [count, setCount] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const supabase = await getBrowserClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user || !active) return;
        const { data, error } = await supabase.rpc("get_my_conversations", {});
        if (!active || error || !Array.isArray(data)) return;
        const total = (data as Array<{ unread_count?: number }>).reduce(
          (sum, c) => sum + (typeof c.unread_count === "number" ? c.unread_count : 0),
          0,
        );
        setCount(total);
        setReady(true);
      } catch {
        /* badge is a convenience only */
      }
    };
    void load();
    const timer = window.setInterval(() => void load(), 60000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [lang]);

  if (!ready) return null;

  return (
    <Link
      href="/messages"
      className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg text-ink-2 hover:bg-tint hover:text-brand"
      aria-label={`${tx("Messages")}${count > 0 ? ` (${count})` : ""}`}
    >
      <MessageCircle className="h-5 w-5" aria-hidden="true" />
      {count > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 animate-pop items-center justify-center rounded-full bg-blood-500 px-1 text-xs font-bold text-white">
          {count > 9 ? "9+" : count}
        </span>
      )}
    </Link>
  );
}
