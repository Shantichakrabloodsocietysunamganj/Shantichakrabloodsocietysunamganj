"use client";

import { useEffect, useState, useCallback } from "react";
import { ListSkeleton } from "@/components/ui/Skeleton";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getBrowserClient } from "@/lib/supabase/lazy";
import { isStaffRole } from "@/lib/roles";
import { useTr } from "@/lib/useLang";
import { localeOf } from "@/lib/format";
import AdminGate from "@/components/admin/AdminGate";
import { Card, CardBody } from "@/components/ui/Card";

export default function AdminActivityPage() {
  const { t: tx, lang } = useTr();
  const [pageSize, setPageSize] = useState(100);
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [logs, setLogs] = useState<any[]>([]);

  const load = useCallback(async () => {
    const supabase = await getBrowserClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }
    const { data: prof } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();
    if (!isStaffRole(prof?.role)) {
      setReady(true);
      return;
    }
    setAuthed(true);
    const { data } = await supabase
      .from("activity_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .order("id").limit(pageSize);
    const rows = data ?? [];
    const uuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const actorIds = Array.from(
      new Set(
        rows
          .map((row) => row.actor)
          .filter(
            (actor): actor is string =>
              typeof actor === "string" && uuid.test(actor),
          ),
      ),
    );
    const { data: actors } = actorIds.length
      ? await supabase
          .from("profiles")
          .select("id, full_name")
          .in("id", actorIds)
      : { data: [] };
    const actorNames = new Map(
      (actors ?? []).map((actor) => [actor.id, actor.full_name]),
    );
    setLogs(
      rows.map((row) => ({
        ...row,
        actorLabel: actorNames.get(row.actor) ?? row.actor,
      })),
    );
    setReady(true);
  }, [router, pageSize]);

  useEffect(() => {
    load();
  }, [load]);

  if (!ready)
    return (
      <ListSkeleton />
    );
  if (!authed)
    return (
      <AdminGate />
    );

  return (
    <div className="space-y-5">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
          {tx("অ্যাক্টিভিটি লগ")}
        </h1>
      </header>
      <div className="space-y-2">
        {logs.map((l) => (
          <Card key={l.id} className="flex items-center justify-between gap-3 p-3 text-sm">
          <CardBody>
            <div>
              <p className="font-medium text-ink">
                {l.action}{" "}
                {l.detail && <span className="text-ink-3">— {l.detail}</span>}
              </p>
              <p className="text-xs text-ink-3">by {l.actorLabel ?? l.actor}</p>
            </div>
            <span className="text-xs text-ink-3">
              {new Date(l.created_at).toLocaleString(localeOf(lang))}
            </span>
          </CardBody>
          </Card>
        ))}
        {logs.length === 0 && (
          <p className="text-center text-sm text-ink-3">
            {tx("এখনো কোনো কার্যকলাপ লগ নেই।")}
          </p>
        )}
      </div>
      {logs.length === pageSize && pageSize < 1000 && (
        <button type="button" className="btn-outline mt-4 min-h-11" onClick={() => setPageSize(n => n + 100)}>
          {lang === "en" ? "Load older records" : "পুরোনো রেকর্ড দেখুন"}
        </button>
      )}
    </div>
  );
}
