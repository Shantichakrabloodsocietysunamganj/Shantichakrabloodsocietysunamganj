"use client";

// অ্যাডমিন ওভারভিউ-এর পুনঃব্যবহৃত ব্লক — আগে AdminPage-এর ভেতরেই ছিল।

import { useState } from "react";
import { useToast } from "@/components/Toast";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import Link from "next/link";
import { ChevronRight, Eye, EyeOff, Trash2 } from "lucide-react";
import type { BloodRequest, Donor } from "@/lib/types";
import { logActivity } from "@/lib/activity";
import { useTr } from "@/lib/useLang";
import { adminGroupsFor } from "@/lib/adminNav";
import ServiceIcon from "@/components/ui/ServiceIcon";
import StatTile from "@/components/ui/StatTile";
import { useLang } from "@/lib/useLang";
import { numLocaleOf } from "@/lib/format";
import { Card, CardBody } from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";

export function StatCard({
  icon,
  label,
  value,
  tone = "brand",
  hint,
  href,
}: {
  icon: string;
  label: string;
  value: number;
  /** ভিউ-সিস্টেমের টোন — আগের `color` স্ট্রিংয়ের বদলে */
  tone?: "brand" | "blood" | "success" | "warning" | "neutral";
  hint?: string;
  href?: string;
}) {
  const lang = useLang();
  return (
    <StatTile
      icon={<ServiceIcon name={icon} className="h-4 w-4" />}
      label={label}
      value={value.toLocaleString(numLocaleOf(lang))}
      hint={hint}
      tone={tone}
      href={href}
    />
  );
}

export function Empty({ text }: { text: string }) {
  return <EmptyState tone="neutral" title={text} />;
}


export function RequestActions({
  req,
  onChanged,
}: {
  req: BloodRequest;
  onChanged: () => void;
}) {
  const { t: tx } = useTr();
  const status = (req as any).status ?? "pending";
  // ক্লায়েন্ট শুধু ক্লিকের সময় লোড হয় — প্রথম বান্ডলে supabase-js থাকে না।
  const getClient = async () => {
    const { createClient } = await import("@/lib/supabase/client");
    return createClient();
  };
  async function setStatus(s: string) {
    const supabase = await getClient();
    await supabase
      .from("blood_requests")
      .update({ status: s })
      .eq("id", req.id);
    logActivity(
      tx("অনুরোধের স্ট্যাটাস পরিবর্তন"),
      `${req.patient_name} → ${s}`,
    );
    onChanged();
  }
  async function remove() {
    const supabase = await getClient();
    await supabase
      .from("blood_requests")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", req.id);
    logActivity(tx("রক্তের অনুরোধ মুছেছেন"), req.patient_name);
    onChanged();
  }
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {status !== "completed" && (
        <button
          onClick={() => setStatus("completed")}
          className="btn-outline btn-sm text-xs text-success"
        >
          {tx("সম্পন্ন")}
        </button>
      )}
      {status !== "cancelled" && (
        <button
          onClick={() => setStatus("cancelled")}
          className="btn-ghost btn-sm text-xs"
        >
          {tx("বাতিল")}
        </button>
      )}
      <button
        onClick={remove}
        className="btn-ghost btn-sm text-xs text-blood"
      >
        {tx("মুছুন")}
      </button>
    </div>
  );
}


export function DonorActions({
  donor,
  onChanged,
}: {
  donor: Pick<Donor, "id" | "full_name" | "approved" | "is_verified">;
  onChanged: () => void;
}) {
  const { t: tx, lang } = useTr();
  const en = lang === "en";
  const confirm = useConfirm();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const labels = {
    approved: donor.approved ? tx("দাতা অনুমোদন বাতিল করেছেন") : tx("দাতা অনুমোদন করেছেন"),
    is_verified: donor.is_verified ? (en ? "Verification withdrawn" : "যাচাই বাতিল করেছেন") : (en ? "Donor verified" : "দাতা যাচাই করেছেন"),
    deleted_at: tx("রক্তদাতা মুছেছেন"),
  };
  const actions = {
    approved: donor.approved ? (en ? "Revoke approval" : "অনুমোদন বাতিল") : tx("অনুমোদন করুন"),
    is_verified: donor.is_verified ? (en ? "Revoke verification" : "যাচাই বাতিল") : (en ? "Mark verified" : "যাচাইকৃত করুন"),
    deleted_at: en ? "Archive" : "আর্কাইভ করুন",
  };
  async function change(field: keyof typeof actions) {
    const verifying = field === "is_verified" && !donor.is_verified;
    if (!await confirm({
      title: `${actions[field]} — ${donor.full_name}`,
      description: verifying
        ? (en ? "Confirm only after checking identity and blood group. This does not grant public consent or medical clearance." : "পরিচয় ও রক্তের গ্রুপ যাচাই করার পরেই নিশ্চিত করুন। এটি তথ্য প্রকাশের সম্মতি বা চিকিৎসাগত ছাড়পত্র নয়।")
        : (en ? "Apply this change to this donor only?" : "শুধু এই দাতার জন্য পরিবর্তনটি প্রয়োগ করবেন?"),
      confirmLabel: actions[field],
      tone: field === "deleted_at" ? "danger" : "default",
    })) return;
    setBusy(true);
    try {
      const patch = field === "deleted_at" ? { deleted_at: new Date().toISOString() } : { [field]: !donor[field] };
      const { createClient } = await import("@/lib/supabase/client");
      let query = createClient().from("donors").update(patch).eq("id", donor.id).is("deleted_at", null);
      if (field !== "deleted_at") query = query.eq(field, donor[field]);
      const { error } = await query.select("id").single();
      if (error) throw error;
      logActivity(labels[field], donor.full_name);
      onChanged();
    } catch {
      toast("error", en ? "Change not confirmed. Refresh and check permissions." : "পরিবর্তন নিশ্চিত হয়নি। পেইজ রিফ্রেশ করে অনুমতি যাচাই করুন।");
    } finally {
      setBusy(false);
    }
  }
  return <div className="flex flex-wrap justify-end gap-1">
    {(["approved", "is_verified", "deleted_at"] as const).map(field => (
      <button type="button" key={field} disabled={busy} onClick={() => change(field)}
        className={`btn-ghost min-h-10 px-2 text-xs ${field === "deleted_at" ? "text-blood" : "text-brand"}`}>
        {actions[field]}
      </button>
    ))}
  </div>;
}

/* ------------------------------------------------------------------

  AdminModuleGrid — overview-তে সব মডিউল, গ্রুপ করা ও রোল-সচেতন।
   লিংকের একক উৎস: lib/adminNav.ts (সাইডবারও একই তালিকা ব্যবহার করে)
------------------------------------------------------------------ */
export function AdminModuleGrid({ role }: { role: string }) {
  const { t: tx } = useTr();

  return (
    <div className="mt-6 space-y-5">
      {adminGroupsFor(role).map((group) => {
        // আমরা এখন overview-তে আছি
        const items = group.items.filter((item) => item.href !== "/admin");
        if (items.length === 0) return null;
        return (
          <section key={group.id}>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-[0.12em] text-ink-3">
              {tx(group.titleBn)}
            </h3>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                >
                <Card variant="interactive" className="group flex items-center gap-3 p-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-tint text-brand">
                    <item.Icon
                      className="h-4.5 w-4.5"
                      strokeWidth={1.9}
                      aria-hidden="true"
                    />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-ui-sm font-semibold text-ink">
                    {tx(item.labelBn)}
                  </span>
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-ink-3 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                  </Card>
                </Link>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
