"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isStaffRole } from "@/lib/roles";
import StatusBadge from "@/components/StatusBadge";
import { useTr } from "@/lib/useLang";

export default function AdminVolunteersPage() {
  const { t: tx } = useTr();
  const supabase = createClient();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [items, setItems] = useState<any[]>([]);

  const load = useCallback(async () => {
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
  }, [supabase, router]);

  useEffect(() => {
    load();
  }, [load]);

  async function setStatus(id: string, status: string) {
    await supabase.from("volunteers").update({ status }).eq("id", id);
    load();
  }
  async function remove(id: string) {
    await supabase.from("volunteers").delete().eq("id", id);
    load();
  }

  if (!ready)
    return <div className="container-page py-20 text-center text-ink-3">{tx("লোড হচ্ছে…")}</div>;
  if (!authed)
    return (
      <div className="container-page py-20 text-center">
        <p className="text-3xl">🛡️</p>
        <p className="mt-2 font-medium text-ink">{tx("শুধু অ্যাডমিনদের জন্য।")}</p>
        <Link href="/" className="btn-outline mt-4">
          {tx("হোমে ফিরুন")}
        </Link>
      </div>
    );

  return (
    <div className="container-page py-10">
      <header className="mb-8 flex items-center justify-between">
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
          {tx("🙋 স্বেচ্ছাসেবক ব্যবস্থাপনা")}
        </h1>
        <Link href="/admin" className="btn-outline">
          {tx("← ড্যাশবোর্ড")}
        </Link>
      </header>

      <div className="space-y-3">
        {items.map((v) => (
          <div key={v.id} className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-ink">
                  {v.full_name} <StatusBadge status={v.status} />
                </p>
                <p className="text-sm text-ink-2">
                  📞 {v.phone} {v.email && `• ✉️ ${v.email}`}
                </p>
                <p className="text-sm text-ink-2">
                  📍 {v.upazila ?? "—"} {v.role && `• ${v.role}`}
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
                    className="btn-outline btn-sm text-xs text-success-700"
                  >
                    {tx("অনুমোদন")}
                  </button>
                )}
                <button
                  onClick={() => remove(v.id)}
                  className="btn-ghost btn-sm text-xs text-blood-600"
                >
                  ✕
                </button>
              </div>
            </div>
          </div>
        ))}
        {items.length === 0 && (
          <p className="text-center text-sm text-ink-3">{tx("কোনো স্বেচ্ছাসেবক নেই।")}</p>
        )}
      </div>
    </div>
  );
}
