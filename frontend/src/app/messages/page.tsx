"use client";

// =============================================================
//  Private request-linked conversations (phase23 inbox).
//  Reads come from get_my_conversations() — participant-only,
//  phone-free. Opening a row marks its messages read (in the RPC).
// =============================================================

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/lazy";
import { GridSkeleton } from "@/components/ui/Skeleton";
import { Card } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Avatar";
import BloodGroupBadge from "@/components/BloodGroupBadge";
import { useTr } from "@/lib/useLang";
import { fmtDate } from "@/lib/format";
import type { MyConversation } from "@/lib/community";

export default function MessagesInboxPage() {
  const { t: tx, lang } = useTr();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<MyConversation[]>([]);

  const load = useCallback(async () => {
    const supabase = await getBrowserClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login?next=%2Fmessages");
      return;
    }
    const { data, error } = await supabase.rpc("get_my_conversations", {});
    if (!error && Array.isArray(data)) setItems(data as MyConversation[]);
    setLoading(false);
  }, [router]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, 30000);
    return () => window.clearInterval(timer);
  }, [load]);

  return (
    <div className="container-page py-10">
      <header className="mb-6">
        <h1 className="flex items-center gap-2 font-display text-2xl font-extrabold tracking-tight text-ink">
          <MessageCircle className="h-6 w-6 text-brand" aria-hidden />
          {tx("Messages")}
        </h1>
        <p className="mt-1 text-sm text-ink-2">
          {tx("Private conversations linked to blood requests. Phone numbers cannot be shared here — please coordinate inside the platform.")}
        </p>
      </header>

      {loading ? (
        <GridSkeleton />
      ) : items.length === 0 ? (
        <Card className="p-6 text-center">
          <p className="text-sm text-ink-2">
            {tx("No conversations yet. When you respond to a request (or someone responds to yours), you can message privately here.")}
          </p>
          <Link href="/requests" className="btn-blood mt-4 min-h-11">
            {tx("Browse blood requests")}
          </Link>
        </Card>
      ) : (
        <ul className="space-y-3">
          {items.map((c) => (
            <li key={c.id}>
              <Link
                href={`/messages/${c.id}`}
                className="block rounded-2xl bg-surface p-4 shadow-sm transition hover:ring-1 hover:ring-brand-200"
              >
                <span className="flex items-start gap-3">
                  <Avatar src={c.other_avatar_url} name={c.other_name ?? "?"} size="md" />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-ink">
                        {c.other_name ?? tx("Member")}
                      </span>
                      {c.blood_group && <BloodGroupBadge group={c.blood_group} size="sm" />}
                      {c.unread_count > 0 && (
                        <span className="rounded-full bg-blood px-2 py-0.5 text-[11px] font-bold text-white">
                          {c.unread_count} {tx("new")}
                        </span>
                      )}
                      <span className="ms-auto shrink-0 text-xs text-ink-3">
                        {c.last_message_at ? fmtDate(c.last_message_at, lang) : ""}
                      </span>
                    </span>
                    <span className="mt-0.5 block truncate text-sm text-ink-2">
                      {c.last_message_body ?? tx("No messages yet")}
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-ink-3">
                      {c.hospital ?? ""} · {c.upazila ?? ""}
                    </span>
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
