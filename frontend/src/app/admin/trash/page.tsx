"use client";

import { useEffect, useState, useCallback } from "react";
import { ListSkeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/Toast";
import { useRouter } from "next/navigation";
import { getBrowserClient } from "@/lib/supabase/lazy";
import { roleHas } from "@/lib/roles";
import BloodGroupBadge from "@/components/BloodGroupBadge";
import { logActivity } from "@/lib/activity";
import { useTr } from "@/lib/useLang";
import { localeOf } from "@/lib/format";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { Trash2 } from "lucide-react";
import AdminGate from "@/components/admin/AdminGate";
import { Card, CardBody } from "@/components/ui/Card";

type TrashTab = "donors" | "requests";

export default function AdminTrashPage() {
  const { t: tx, lang } = useTr();
  const toast = useToast();
  const confirmDialog = useConfirm();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [tab, setTab] = useState<TrashTab>("donors");
  const [donors, setDonors] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);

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
    if (!roleHas(prof?.role, "donors.manage")) {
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
        .select("id, patient_name, blood_group, deleted_at")
        .not("deleted_at", "is", null)
        .order("deleted_at", { ascending: false }),
    ]);
    setDonors(d.data ?? []);
    setRequests(r.data ?? []);
    setReady(true);
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  async function changeArchive(table: "donors" | "blood_requests", id: string, name: string, permanent: boolean) {
    const supabase = await getBrowserClient();
    const en = lang === "en";
    const label = permanent ? tx("স্থায়ীভাবে মুছুন") : (en ? "Restore" : "ফিরিয়ে আনুন");
    if (!await confirmDialog({
      title: `${label} — ${name}`,
      description: permanent ? tx("এটি আর ফেরত আনা যাবে না।") : (en ? "Check for an existing record and review visibility before restoring." : "ফিরিয়ে আনার আগে একই রেকর্ড আছে কি না ও প্রকাশের অনুমতি যাচাই করুন।"),
      confirmLabel: label,
      tone: permanent ? "danger" : "default",
    })) return;
    setBusy(true);
    try {
      const source = supabase.from(table);
      const query = permanent ? source.delete() : source.update({ deleted_at: null });
      const { error } = await query.eq("id", id).not("deleted_at", "is", null).select("id").single();
      if (error) {
        toast("error", error.code === "23505"
          ? (en ? "Duplicate record. Review the existing entry first." : "একই রেকর্ড রয়েছে। আগে বর্তমান তথ্য যাচাই করুন।")
          : (en ? "Change not confirmed. Check permissions and reload." : "পরিবর্তন নিশ্চিত হয়নি। অনুমতি যাচাই করে রিফ্রেশ করুন।"));
        return;
      }
      logActivity(`${table}: ${label}`, name);
      await load();
    } finally {
      setBusy(false);
    }
  }

  if (!ready)
    return (
      <ListSkeleton />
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
        <Card className="p-12 text-center">
        <CardBody>
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-surface-2 text-ink-3">
            <Trash2 className="h-5 w-5" strokeWidth={1.6} aria-hidden="true" />
          </span>
          <p className="mt-3 font-medium text-ink">{tx("ট্র্যাশ খালি")}</p>
          <p className="mt-1 text-sm text-ink-2">
            {tx("কোনো আইটেম soft-delete করা হয়নি।")}
          </p>
          </CardBody>
        </Card>
      ) : (
        <div className="space-y-3">
          {tab === "donors" &&
            donors.map((d) => (
              <Card key={d.id} className="flex items-center justify-between gap-3 p-4">
              <CardBody>
                <div className="flex items-center gap-3">
                  <BloodGroupBadge group={d.blood_group} size="sm" />
                  <div>
                    <p className="font-medium text-ink">{d.full_name}</p>
                    <p className="text-xs text-ink-3">
                      {tx("মুছেছেন:")}{" "}
                      {d.deleted_at
                        ? new Date(d.deleted_at).toLocaleString(localeOf(lang))
                        : ""}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => changeArchive("donors", d.id, d.full_name, false)}
                    disabled={busy}
                    className="btn-outline btn-sm text-xs text-success"
                  >
                    ↩️ {lang === "en" ? "Restore" : "ফিরিয়ে আনুন"}
                  </button>
                  <button
                    onClick={() => changeArchive("donors", d.id, d.full_name, true)}
                    disabled={busy}
                    className="btn-ghost btn-sm text-xs text-blood"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden /> Permanent
                  </button>
                </div>
              </CardBody>
              </Card>
            ))}
          {tab === "requests" &&
            requests.map((r) => (
              <Card key={r.id} className="flex items-center justify-between gap-3 p-4">
              <CardBody>
                <div className="flex items-center gap-3">
                  <BloodGroupBadge group={r.blood_group} size="sm" />
                  <div>
                    <p className="font-medium text-ink">{r.patient_name}</p>
                    <p className="text-xs text-ink-3">
                      {tx("মুছেছেন:")}{" "}
                      {r.deleted_at
                        ? new Date(r.deleted_at).toLocaleString(localeOf(lang))
                        : ""}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => changeArchive("blood_requests", r.id, r.patient_name, false)}
                    disabled={busy}
                    className="btn-outline btn-sm text-xs text-success"
                  >
                    ↩️ {lang === "en" ? "Restore" : "ফিরিয়ে আনুন"}
                  </button>
                  <button
                    onClick={() => changeArchive("blood_requests", r.id, r.patient_name, true)}
                    disabled={busy}
                    className="btn-ghost btn-sm text-xs text-blood"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden /> Permanent
                  </button>
                </div>
              </CardBody>
              </Card>
            ))}
        </div>
      )}
    </div>
  );
}
