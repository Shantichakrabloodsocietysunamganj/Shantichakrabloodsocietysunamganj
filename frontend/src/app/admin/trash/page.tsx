"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isStaffRole } from "@/lib/roles";
import BloodGroupBadge from "@/components/BloodGroupBadge";
import { logActivity } from "@/lib/activity";
import { useTr } from "@/lib/useLang";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { Trash2 } from "lucide-react";
import AdminGate from "@/components/admin/AdminGate";

type TrashTab = "donors" | "requests";

export default function AdminTrashPage() {
  const { t: tx } = useTr();
  const confirmDialog = useConfirm();
  const supabase = createClient();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [tab, setTab] = useState<TrashTab>("donors");
  const [donors, setDonors] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);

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
    const [d, r] = await Promise.all([
      supabase
        .from("donors")
        .select("id, full_name, blood_group, deleted_at")
        .not("deleted_at", "is", null)
        .order("deleted_at", { ascending: false }),
      supabase
        .from("blood_requests")
        .select("*")
        .not("deleted_at", "is", null)
        .order("deleted_at", { ascending: false }),
    ]);
    setDonors(d.data ?? []);
    setRequests(r.data ?? []);
    setReady(true);
  }, [supabase, router]);

  useEffect(() => {
    load();
  }, [load]);

  async function restoreDonor(id: string, name: string) {
    setBusy(true);
    await supabase.from("donors").update({ deleted_at: null }).eq("id", id);
    logActivity(tx("দাতা restore করেছেন"), name);
    setBusy(false);
    load();
  }
  async function restoreReq(id: string, name: string) {
    setBusy(true);
    await supabase
      .from("blood_requests")
      .update({ deleted_at: null })
      .eq("id", id);
    logActivity(tx("অনুরোধ restore করেছেন"), name);
    setBusy(false);
    load();
  }
  async function permDeleteDonor(id: string, name: string) {
    const ok = await confirmDialog({
      title: `"${name}" ${tx("স্থায়ীভাবে মুছবেন?")}`,
      description: tx("এটি আর ফেরত আনা যাবে না।"),
      confirmLabel: tx("স্থায়ীভাবে মুছুন"),
      tone: "danger",
    });
    if (!ok) return;
    setBusy(true);
    await supabase.from("donors").delete().eq("id", id);
    logActivity(tx("দাতা স্থায়ীভাবে মুছেছেন"), name);
    setBusy(false);
    load();
  }
  async function permDeleteReq(id: string, name: string) {
    const ok = await confirmDialog({
      title: `"${name}" ${tx("স্থায়ীভাবে মুছবেন?")}`,
      description: tx("এটি আর ফেরত আনা যাবে না।"),
      confirmLabel: tx("স্থায়ীভাবে মুছুন"),
      tone: "danger",
    });
    if (!ok) return;
    setBusy(true);
    await supabase.from("blood_requests").delete().eq("id", id);
    logActivity(tx("অনুরোধ স্থায়ীভাবে মুছেছেন"), name);
    setBusy(false);
    load();
  }

  if (!ready)
    return (
      <div className="py-16 text-center text-ink-3">{tx("লোড হচ্ছে…")}</div>
    );
  if (!authed)
    return (
      <AdminGate />
    );

  const active = tab === "donors" ? donors : requests;

  return (
    <div className="space-y-5">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
            {tx("ট্র্যাশ — মুছে ফেলা আইটেম")}
          </h1>
          <p className="text-sm text-ink-2">
            {tx("soft-delete করা আইটেম এখানে — restore বা স্থায়ীভাবে মুছুন।")}
          </p>
        </div>
      </header>

      <nav className="mb-6 flex gap-2">
        <button
          onClick={() => setTab("donors")}
          className={`rounded-xl px-4 py-2 text-sm font-medium transition ${tab === "donors" ? "bg-brand-600 text-white" : "bg-surface text-ink-2 ring-1 ring-line"}`}
        >
          {tx("দাতা (")}
          {donors.length})
        </button>
        <button
          onClick={() => setTab("requests")}
          className={`rounded-xl px-4 py-2 text-sm font-medium transition ${tab === "requests" ? "bg-brand-600 text-white" : "bg-surface text-ink-2 ring-1 ring-line"}`}
        >
          {tx("অনুরোধ (")}
          {requests.length})
        </button>
      </nav>

      {active.length === 0 ? (
        <div className="card p-12 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-surface-2 text-ink-3">
            <Trash2 className="h-5 w-5" strokeWidth={1.6} aria-hidden="true" />
          </span>
          <p className="mt-3 font-medium text-ink">{tx("ট্র্যাশ খালি")}</p>
          <p className="mt-1 text-sm text-ink-2">
            {tx("কোনো আইটেম soft-delete করা হয়নি।")}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {tab === "donors" &&
            donors.map((d) => (
              <div
                key={d.id}
                className="card flex items-center justify-between gap-3 p-4"
              >
                <div className="flex items-center gap-3">
                  <BloodGroupBadge group={d.blood_group} size="sm" />
                  <div>
                    <p className="font-medium text-ink">{d.full_name}</p>
                    <p className="text-xs text-ink-3">
                      {tx("মুছেছেন:")}{" "}
                      {d.deleted_at
                        ? new Date(d.deleted_at).toLocaleString("bn-BD")
                        : ""}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => restoreDonor(d.id, d.full_name)}
                    disabled={busy}
                    className="btn-outline btn-sm text-xs text-success-700"
                  >
                    ↩️ Restore
                  </button>
                  <button
                    onClick={() => permDeleteDonor(d.id, d.full_name)}
                    disabled={busy}
                    className="btn-ghost btn-sm text-xs text-blood-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden /> Permanent
                  </button>
                </div>
              </div>
            ))}
          {tab === "requests" &&
            requests.map((r) => (
              <div
                key={r.id}
                className="card flex items-center justify-between gap-3 p-4"
              >
                <div className="flex items-center gap-3">
                  <BloodGroupBadge group={r.blood_group} size="sm" />
                  <div>
                    <p className="font-medium text-ink">{r.patient_name}</p>
                    <p className="text-xs text-ink-3">
                      {tx("মুছেছেন:")}{" "}
                      {r.deleted_at
                        ? new Date(r.deleted_at).toLocaleString("bn-BD")
                        : ""}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => restoreReq(r.id, r.patient_name)}
                    disabled={busy}
                    className="btn-outline btn-sm text-xs text-success-700"
                  >
                    ↩️ Restore
                  </button>
                  <button
                    onClick={() => permDeleteReq(r.id, r.patient_name)}
                    disabled={busy}
                    className="btn-ghost btn-sm text-xs text-blood-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden /> Permanent
                  </button>
                </div>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
