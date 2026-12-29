"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { ListSkeleton } from "@/components/ui/Skeleton";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { isStaffRole } from "@/lib/roles";
import StatusBadge from "@/components/StatusBadge";
import { useTr } from "@/lib/useLang";
import AdminGate from "@/components/admin/AdminGate";
import { Phone, Mail, MapPin } from "lucide-react";
import { Card, CardBody } from "@/components/ui/Card";

export default function AdminVolunteersPage() {
  const { t: tx } = useTr();
  // Supabase ক্লায়েন্ট চাহিদা-অনুযায়ী লোড হয় — তালিকা আগে দেখা যায়।
  const getClient = useMemo(
    () => async () => {
      const { createClient } = await import("@/lib/supabase/client");
      return createClient();
    },
    [],
  );
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [items, setItems] = useState<any[]>([]);

  const load = useCallback(async () => {
    const supabase = await getClient();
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
      .from("volunteers")
      .select("*")
      .order("created_at", { ascending: false });
    setItems(data ?? []);
    setReady(true);
  }, [getClient, router]);

  useEffect(() => {
    load();
  }, [load]);

  async function setStatus(id: string, status: string) {
    const supabase = await getClient();
    await supabase.from("volunteers").update({ status }).eq("id", id);
    load();
  }
  async function remove(id: string) {
    const supabase = await getClient();
    await supabase.from("volunteers").delete().eq("id", id);
    load();
  }

  if (!ready) return <ListSkeleton />;
  if (!authed)
    return (
      <AdminGate />
    );

  return (
    <div className="space-y-5">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
          {tx("স্বেচ্ছাসেবক ব্যবস্থাপনা")}
        </h1>
      </header>

      <div className="space-y-3">
        {items.map((v) => (
          <Card key={v.id} className="p-5">
          <CardBody>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-ink">
                  {v.full_name} <StatusBadge status={v.status} />
                </p>
                <p className="text-sm text-ink-2">
                  <span className="inline-flex items-center gap-1"><Phone className="h-3 w-3 shrink-0" aria-hidden />{v.phone}</span>{" "}
                  {v.email && <span className="inline-flex items-center gap-1">• <Mail className="h-3 w-3 shrink-0" aria-hidden />{v.email}</span>}
                </p>
                <p className="text-sm text-ink-2">
                  <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3 shrink-0" aria-hidden />{v.upazila ?? "—"}</span>{" "}
                  {v.role && `• ${v.role}`}
                </p>
              </div>
              <div className="flex gap-2">
                {v.status === "active" ? (
                  <button
                    onClick={() => setStatus(v.id, "inactive")}
                    className="btn-outline btn-sm text-xs"
                  >
                    {tx("নিষ্ক্রিয় করুন")}
                  </button>
                ) : (
                  <button
                    onClick={() => setStatus(v.id, "active")}
                    className="btn-outline btn-sm text-xs text-success"
                  >
                    {tx("অনুমোদন")}
                  </button>
                )}
                <button
                  onClick={() => remove(v.id)}
                  className="btn-ghost btn-sm text-xs text-blood"
                >
                  ✕
                </button>
              </div>
            </div>
          </CardBody>
          </Card>
        ))}
        {items.length === 0 && (
          <p className="text-center text-sm text-ink-3">{tx("কোনো স্বেচ্ছাসেবক নেই।")}</p>
        )}
      </div>
    </div>
  );
}
