"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useTr } from "@/lib/useLang";
import { fmtDate } from "@/lib/format";
import { isAdminRole } from "@/lib/roles";

export default function AdminUsersPage() {
  const { t: tx, lang } = useTr();
  const supabase = createClient();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const load = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }
    setCurrentUserId(user.id);
    const { data: me } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();
    if (!isAdminRole(me?.role)) {
      setReady(true);
      return;
    }
    setAuthed(true);
    const { data } = await supabase
      .from("profiles")
      .select("id, full_name, role, is_verified, is_active, created_at")
      .order("created_at", { ascending: false });
    setUsers(data ?? []);
    setReady(true);
  }, [supabase, router]);

  useEffect(() => {
    load();
  }, [load]);

  async function setRole(id: string, role: string, name: string) {
    if (busy || id === currentUserId) return;
    setBusy(true);
    setStatus(null);
    const { error } = await supabase.rpc("set_member_role", {
      p_target: id,
      p_new_role: role,
    });
    setBusy(false);
    if (error) setStatus(`❌ ${error.message}`);
    else {
      setStatus(`✅ ${tx("রোল পরিবর্তন হয়েছে")} — ${name || ""}`);
      await load();
    }
  }

  async function toggleVerify(id: string, isActive: boolean, val: boolean) {
    if (busy || id === currentUserId) return;
    setBusy(true);
    setStatus(null);
    const { error } = await supabase.rpc("set_member_status", {
      p_target: id,
      p_is_active: isActive,
      p_is_verified: val,
    });
    setBusy(false);
    if (error) setStatus(`❌ ${error.message}`);
    else {
      setStatus(`✅ ${tx("যাচাইকরণের অবস্থা আপডেট হয়েছে।")}`);
      await load();
    }
  }

  const ROLES = [
    { value: "member", label: "Member", icon: "👤" },
    { value: "moderator", label: "Moderator", icon: "🔹" },
    { value: "cashier", label: "Cashier", icon: "💳" },
    { value: "general_secretary", label: "General Secretary", icon: "🗂️" },
    { value: "president", label: "President", icon: "🏅" },
    { value: "founder", label: "Founder", icon: "🛡️" },
  ];

  if (!ready)
    return (
      <div className="py-16 text-center text-ink-3">{tx("লোড হচ্ছে…")}</div>
    );
  if (!authed)
    return (
      <div className="py-16 text-center">
        <p className="text-3xl">🛡️</p>
        <p className="mt-2 font-medium text-ink">
          {tx("শুধু অ্যাডমিনদের জন্য।")}
        </p>
        <Link href="/" className="btn-outline mt-4">
          {tx("হোমে ফিরুন")}
        </Link>
      </div>
    );

  return (
    <div className="space-y-5">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
            👥 User & Role Management
          </h1>
          <p className="text-sm text-ink-2">
            {tx("সব নিবন্ধিত ইউজার ও তাদের role পরিচালনা করুন।")}
          </p>
        </div>
      </header>

      {status && (
        <p
          className="mb-4 rounded-xl bg-tint px-4 py-3 text-sm text-brand-700"
          role="status"
        >
          {status}
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-3 mb-6">
        <div className="card p-4 text-center">
          <p className="text-2xl font-extrabold text-ink">{users.length}</p>
          <p className="text-xs text-ink-3">Total Users</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-extrabold text-brand-600">
            {users.filter((u) => ["admin", "founder"].includes(u.role)).length}
          </p>
          <p className="text-xs text-ink-3">Founders</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-extrabold text-success-600">
            {users.filter((u) => u.is_verified).length}
          </p>
          <p className="text-xs text-ink-3">Verified</p>
        </div>
      </div>

      <div className="space-y-3">
        {users.map((u) => (
          <div
            key={u.id}
            className="card flex flex-wrap items-center justify-between gap-3 p-4"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-tint text-sm font-bold text-brand-600">
                {(u.full_name ?? "?").charAt(0)}
              </span>
              <div>
                <p className="font-medium text-ink">
                  {u.full_name ?? "Unknown"}{" "}
                  {u.is_verified && <span className="text-success-600">✓</span>}
                </p>
                <p className="text-xs text-ink-3">
                  joined {fmtDate(u.created_at, lang)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {/* Verify toggle */}
              <button
                onClick={() => toggleVerify(u.id, u.is_active, !u.is_verified)}
                disabled={busy || u.id === currentUserId}
                className={`btn-ghost !px-2 !py-1.5 text-xs ${u.is_verified ? "text-success-700" : "text-ink-3"}`}
              >
                {u.is_verified ? "✓ Verified" : "Unverified"}
              </button>
              {/* Role selector — role changes are audited server-side. */}
              {u.role === "partner_org" ? (
                <span className="rounded-lg bg-surface-2 px-3 py-2 text-xs text-ink-2">
                  Partner organization
                </span>
              ) : (
                <select
                  value={
                    u.role === "admin" || u.role === "founder"
                      ? "founder"
                      : u.role === "user" || u.role === "donor"
                        ? "member"
                        : u.role
                  }
                  onChange={(e) => setRole(u.id, e.target.value, u.full_name)}
                  disabled={busy || u.id === currentUserId}
                  className="input !w-auto !py-1.5 text-xs"
                >
                  {ROLES.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.icon} {r.label}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
        ))}
        {users.length === 0 && (
          <p className="py-10 text-center text-sm text-ink-3">
            {tx("কোনো নিবন্ধিত ইউজার নেই।")}
          </p>
        )}
      </div>
    </div>
  );
}
