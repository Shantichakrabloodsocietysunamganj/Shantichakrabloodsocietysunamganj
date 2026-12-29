"use client";

// =============================================================
//  নম্বরের অনুরোধ — `/admin/contact-requests`
//
//  কেউ দাতার নম্বর চাইলে এখানে অনুরোধ জমা হয়। প্রতিষ্ঠাতার নিয়ম:
//  "ফোন করে কথা বলে তবেই অনুমোদন" — তাই অনুরোধকারীর নম্বরটা বড় করে
//  দেখানো হয়, ট্যাপ করলেই কল যায়।
//
//  অনুমোদন দিলে ওই ব্যক্তি ৩ মিনিটের জন্য নম্বর দেখতে পান (ডেটাবেসেই
//  সময় ঠিক হয় — এখানে শুধু অনুমতি দেওয়া হয়)।
// =============================================================

import { useCallback, useEffect, useMemo, useState } from "react";
import { ListSkeleton } from "@/components/ui/Skeleton";
import { useRouter } from "next/navigation";
import { Check, Clock, Phone, RefreshCw, X } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/lazy";
import { CONTACT_REVEAL_MINUTES, canReviewContactRequests } from "@/lib/roles";
import { useTr } from "@/lib/useLang";
import { useToast } from "@/components/Toast";
import { dbErrorMessage } from "@/lib/dbError";
import { shortDate, telHref } from "@/lib/format";
import AdminGate from "@/components/admin/AdminGate";
import { Card, CardBody } from "@/components/ui/Card";

type RequestRow = {
  id: string;
  donor_name: string | null;
  donor_group: string | null;
  donor_upazila: string | null;
  requester_name: string;
  requester_phone: string;
  reason: string | null;
  created_at: string;
  status: "pending" | "approved" | "rejected";
  reveal_until: string | null;
};

const TABS = [
  { id: "pending", bn: "অপেক্ষমাণ" },
  { id: "approved", bn: "অনুমোদিত" },
  { id: "rejected", bn: "না-নেওয়া" },
] as const;

export default function AdminContactRequestsPage() {
  const { t: tx, lang } = useTr();
  const toast = useToast();
  const router = useRouter();

  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [rows, setRows] = useState<RequestRow[]>([]);
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("pending");
  const [busyId, setBusyId] = useState<string | null>(null);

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
    if (!canReviewContactRequests(prof?.role)) {
      setReady(true);
      return;
    }
    setAuthed(true);

    const { data, error } = await supabase.rpc("list_contact_reveal_requests", { p_limit: 200 });
    if (error) {
      setRows([]);
    } else {
      setRows((data as RequestRow[]) ?? []);
    }
    setReady(true);
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(
    () => ({
      pending: rows.filter((r) => r.status === "pending").length,
      approved: rows.filter((r) => r.status === "approved").length,
      rejected: rows.filter((r) => r.status === "rejected").length,
    }),
    [rows],
  );

  const shown = rows.filter((r) => r.status === tab);

  async function review(row: RequestRow, approve: boolean) {
    const supabase = await getBrowserClient();
    if (!approve && !window.confirm(tx("এই অনুরোধটি না নিয়ে বাতিল করবেন?"))) return;

    setBusyId(row.id);
    const { error } = await supabase.rpc("review_contact_reveal", {
      p_request_id: row.id,
      p_approve: approve,
      p_minutes: CONTACT_REVEAL_MINUTES,
    });
    setBusyId(null);

    if (error) {
      toast("error", dbErrorMessage(error as never, lang));
      return;
    }
    toast(
      "success",
      approve
        ? tx(`অনুমোদন হয়েছে — ${CONTACT_REVEAL_MINUTES} মিনিটের জন্য নম্বর দেখা যাবে।`)
        : tx("অনুরোধটি না নিয়ে বাতিল করা হয়েছে।"),
    );
    load();
  }

  if (!ready) return <ListSkeleton />;
  if (!authed) return <AdminGate />;

  return (
    <div className="space-y-5">
      <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
            {tx("নম্বরের অনুরোধ")}
          </h1>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-ink-2">
            {tx("দাতার নম্বর চাইলে অনুরোধ এখানে আসে। ফোন করে কথা বলে নিশ্চিত হয়ে অনুমোদন দিন — এরপর তিনি কেবল")}{" "}
            {CONTACT_REVEAL_MINUTES}{" "}
            {tx("মিনিটের জন্য নম্বরটি দেখতে পাবেন।")}
          </p>
        </div>
        <button type="button" onClick={load} className="btn-ghost btn-sm">
          <RefreshCw className="mr-1 inline h-4 w-4" aria-hidden="true" />
          {tx("রিফ্রেশ")}
        </button>
      </header>

      <div className="flex flex-wrap gap-2" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={
              tab === t.id
                ? "rounded-lg bg-brand px-3 py-1.5 text-sm font-bold text-white"
                : "rounded-lg border border-line px-3 py-1.5 text-sm font-semibold text-ink-2 hover:bg-surface-2"
            }
          >
            {tx(t.bn)} ({counts[t.id]})
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {shown.map((r) => {
          const liveUntil = r.reveal_until ? new Date(r.reveal_until) : null;
          const stillLive = liveUntil ? liveUntil.getTime() > Date.now() : false;
          return (
            <Card key={r.id} className="p-4">
            <CardBody>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-sm text-ink-2">
                    {tx("দাতা")}: <strong className="text-ink">{r.donor_name ?? "—"}</strong>
                    {r.donor_group ? ` · ${r.donor_group}` : ""}
                    {r.donor_upazila ? ` · ${r.donor_upazila}` : ""}
                  </p>
                  <p className="mt-1 text-xs text-ink-3">
                    {tx("অনুরোধ")}: {shortDate(r.created_at, lang)}
                  </p>
                </div>
                {r.status === "approved" && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {stillLive && r.reveal_until
                      ? tx("নম্বর খোলা আছে")
                      : tx("সময় শেষ")}
                  </span>
                )}
              </div>

              <div className="mt-3 rounded-xl bg-surface-2 p-3">
                <p className="text-xs font-semibold text-ink-2">{tx("যিনি চাইছেন")}</p>
                <p className="mt-0.5 font-semibold text-ink">{r.requester_name}</p>
                <a
                  href={telHref(r.requester_phone)}
                  className="mt-1 inline-flex items-center gap-1.5 text-lg font-bold tracking-wide text-brand"
                  dir="ltr"
                >
                  <Phone className="h-4 w-4" aria-hidden="true" />
                  {r.requester_phone}
                </a>
                {r.reason && (
                  <p className="mt-2 text-sm leading-6 text-ink-2">
                    {tx("কারণ")}: {r.reason}
                  </p>
                )}
              </div>

              {r.status === "pending" && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => review(r, true)}
                    disabled={busyId === r.id}
                    className="btn-primary btn-sm"
                  >
                    <Check className="mr-1 inline h-4 w-4" aria-hidden="true" />
                    {tx(`ফোন করে যাচাই হয়েছে — ${CONTACT_REVEAL_MINUTES} মিনিটের জন্য দিন`)}
                  </button>
                  <button
                    type="button"
                    onClick={() => review(r, false)}
                    disabled={busyId === r.id}
                    className="btn-ghost btn-sm text-blood"
                  >
                    <X className="mr-1 inline h-4 w-4" aria-hidden="true" />
                    {tx("দেব না")}
                  </button>
                </div>
              )}

              {r.status === "approved" && r.reveal_until && (
                <p className="mt-2 text-xs text-ink-2" dir="ltr">
                  {new Date(r.reveal_until).toLocaleString(lang === "en" ? "en-GB" : "bn-BD")}
                </p>
              )}
            </CardBody>
            </Card>
          );
        })}

        {shown.length === 0 && (
          <p className="rounded-xl border border-dashed border-line py-10 text-center text-sm text-ink-3">
            {tab === "pending"
              ? tx("এই মুহূর্তে কোনো নতুন অনুরোধ নেই।")
              : tx("এই তালিকায় কিছু নেই।")}
          </p>
        )}
      </div>
    </div>
  );
}
