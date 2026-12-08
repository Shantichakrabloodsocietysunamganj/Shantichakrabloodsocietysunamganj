"use client";

// অ্যাডমিন ওভারভিউ-এর পুনঃব্যবহৃত ব্লক — আগে AdminPage-এর ভেতরেই ছিল।

import Link from "next/link";
import { ChevronRight, Eye, EyeOff, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { BloodRequest, Donor } from "@/lib/types";
import { logActivity } from "@/lib/activity";
import { useTr } from "@/lib/useLang";
import { ADMIN_GROUPS } from "@/lib/adminNav";
import { isAdminRole, isFinanceRole } from "@/lib/roles";
import ServiceIcon from "@/components/ui/ServiceIcon";

export function StatCard({
  icon,
  label,
  value,
  color,
}: {
  icon: string;
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div className="card p-5">
      <div
        className={`flex h-11 w-11 items-center justify-center rounded-xl ${color}`}
      >
        <ServiceIcon name={icon} className="h-5 w-5" />
      </div>
      <p className="mt-3 text-3xl font-bold tracking-tight text-ink">
        {value.toLocaleString("bn-BD")}
      </p>
      <p className="text-sm text-ink-2">{label}</p>
    </div>
  );
}

export function Empty({ text }: { text: string }) {
  return <div className="card p-10 text-center text-ink-3">{text}</div>;
}


export function RequestActions({
  req,
  onChanged,
}: {
  req: BloodRequest;
  onChanged: () => void;
}) {
  const { t: tx } = useTr();
  const supabase = createClient();
  const status = (req as any).status ?? "pending";
  async function setStatus(s: string) {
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
          className="btn-outline btn-sm text-xs text-success-700"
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
        className="btn-ghost btn-sm text-xs text-blood-600"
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
  donor: Pick<Donor, "id" | "full_name" | "approved">;
  onChanged: () => void;
}) {
  const { t: tx } = useTr();
  const supabase = createClient();
  async function toggleApproved() {
    await supabase
      .from("donors")
      .update({ approved: !donor.approved })
      .eq("id", donor.id);
    logActivity(
      donor.approved
        ? tx("দাতা অনুমোদন বাতিল করেছেন")
        : tx("দাতা অনুমোদন করেছেন"),
      donor.full_name,
    );
    onChanged();
  }
  async function remove() {
    await supabase
      .from("donors")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", donor.id);
    logActivity(tx("রক্তদাতা মুছেছেন"), donor.full_name);
    onChanged();
  }
  return (
    <div className="flex items-center justify-end gap-1">
      <button
        onClick={toggleApproved}
        className={
          donor.approved
            ? "btn-ghost px-2 py-1 text-xs text-success-700"
            : "btn-primary px-2 py-1 text-xs"
        }
      >
        {donor.approved ? tx("✓ অনুমোদিত") : tx("অনুমোদন করুন")}
      </button>
      <button
        onClick={remove}
        className="btn-ghost btn-sm text-xs text-blood-600"
      >
        ✕
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------

  AdminModuleGrid — overview-তে সব মডিউল, গ্রুপ করা ও রোল-সচেতন।
   লিংকের একক উৎস: lib/adminNav.ts (সাইডবারও একই তালিকা ব্যবহার করে)
------------------------------------------------------------------ */
export function AdminModuleGrid({ role }: { role: string }) {
  const { t: tx } = useTr();
  const admin = isAdminRole(role);
  const finance = isFinanceRole(role);

  return (
    <div className="mt-6 space-y-5">
      {ADMIN_GROUPS.map((group) => {
        const items = group.items.filter((item) => {
          if (item.href === "/admin") return false; // আমরা এখন overview-তে আছি
          if (item.adminOnly && !admin) return false;
          if (item.finance && !finance) return false;
          return true;
        });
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
                  className="group flex items-center gap-3 rounded-2xl border border-line bg-surface p-3 shadow-xs transition-all duration-200 hover:border-line-strong hover:shadow-card"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-tint text-brand-600">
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
                </Link>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
