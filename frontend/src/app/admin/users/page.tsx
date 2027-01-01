"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { ListSkeleton } from "@/components/ui/Skeleton";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTr } from "@/lib/useLang";
import { dbErrorMessage } from "@/lib/dbError";
import { StatusLine, type StatusKind } from "@/components/ui/StatusLine";
import { Card, CardBody } from "@/components/ui/Card";
import StatTile from "@/components/ui/StatTile";
import { fmtDate } from "@/lib/format";
import { roleLabelBn, roleHas } from "@/lib/roles";
import AdminGate from "@/components/admin/AdminGate";
import { Users } from "lucide-react";

export default function AdminUsersPage() {
  const { t: tx, lang } = useTr();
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
  const [users, setUsers] = useState<any[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ kind: StatusKind; text: string } | null>(null);
  /**
   * কোন মডারেটরকে ডোনারের ফোন নম্বর দেখার বিশেষ অনুমতি দেওয়া আছে।
   * আগে এই কাজটি শুধু SQL দিয়েই সম্ভব ছিল — `set_donor_contact_permission`।
   * এখন admin/admin-স্তরের ব্যবহারকারী এখান থেকেই দিতে/ফেরাতে পারেন, আর
   * প্রতিটি পরিবর্তন সার্ভারে activity_logs-এ লেখা হয়।
   */
  const [contactGrants, setContactGrants] = useState<Record<string, boolean>>({});

  const load = useCallback(async () => {
    const supabase = await getClient();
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
    if (!roleHas(me?.role, "members.manage")) {
      setReady(true);
      return;
    }
    setAuthed(true);
    const { data } = await supabase
      .from("profiles")
      .select("id, full_name, role, is_verified, is_active, created_at")
      .order("created_at", { ascending: false });
    setUsers(data ?? []);

    // ফোন-অনুমতির বর্তমান অবস্থা (RLS: শুধু নিজের গ্র্যান্ট বা admin পড়তে পারে)
    const { data: grants } = await supabase
      .from("user_permission_grants")
      .select("user_id, permission_key")
      .eq("permission_key", "donor.contact.read");
    const map: Record<string, boolean> = {};
    for (const g of (grants ?? []) as { user_id: string }[]) map[g.user_id] = true;
    setContactGrants(map);

    setReady(true);
  }, [getClient, router]);

  useEffect(() => {
    load();
  }, [load]);

  async function setRole(id: string, role: string, name: string) {
    if (busy || id === currentUserId) return;
    setBusy(true);
    setStatus(null);
    const supabase = await getClient();
    const { error } = await supabase.rpc("set_member_role", {
      p_target: id,
      p_new_role: role,
    });
    setBusy(false);
    if (error) setStatus({ kind: "error", text: dbErrorMessage(error, lang) });
    else {
      setStatus({ kind: "ok", text: `${tx("রোল পরিবর্তন হয়েছে")} — ${name || ""}` });
      await load();
    }
  }

  async function toggleVerify(id: string, isActive: boolean, val: boolean) {
    if (busy || id === currentUserId) return;
    setBusy(true);
    setStatus(null);
    const supabase = await getClient();
    const { error } = await supabase.rpc("set_member_status", {
      p_target: id,
      p_is_active: isActive,
      p_is_verified: val,
    });
    setBusy(false);
    if (error) setStatus({ kind: "error", text: dbErrorMessage(error, lang) });
    else {
      setStatus({ kind: "ok", text: tx("যাচাইকরণের অবস্থা আপডেট হয়েছে।") });
      await load();
    }
  }

  /**
   * ডোনার-ফোন দেখার অনুমতি চালু/বন্ধ। সার্ভারই চূড়ান্ত সীমা:
   * শুধু সক্রিয় মডারেটরকে দেওয়া যায়, এবং `members.manage` লাগে।
   */
  async function toggleContactPermission(id: string, val: boolean, name: string) {
    if (busy) return;
    setBusy(true);
    setStatus(null);
    const supabase = await getClient();
    const { error } = await supabase.rpc("set_donor_contact_permission", {
      p_user_id: id,
      p_enabled: val,
    });
    setBusy(false);
    if (error) {
      setStatus({ kind: "error", text: dbErrorMessage(error, lang) });
      return;
    }
    setStatus({
      kind: "ok",
      text: val
        ? `${tx("ফোন দেখার অনুমতি দেওয়া হয়েছে")} — ${name || ""}`
        : `${tx("ফোন দেখার অনুমতি প্রত্যাহার করা হয়েছে")} — ${name || ""}`,
    });
    await load();
  }

  // রোলের নাম বাংলায় — `roleLabelBn` আগেই ছিল, কিন্তু এই তালিকা সেটা
  // ব্যবহার করত না, তাই বাংলা UI-তে ইংরেজি নাম দেখাত।
  const ROLES = ["member", "volunteer", "team_leader", "moderator", "cashier", "general_secretary", "president", "founder"].map(
    (value) => ({ value, label: roleLabelBn(value) }),
  );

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
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-bold tracking-tight text-ink">
            <Users className="h-6 w-6 text-brand" aria-hidden />
            {tx("ব্যবহারকারী ও রোল ব্যবস্থাপনা")}
          </h1>
          <p className="text-sm text-ink-2">
            {tx("সব নিবন্ধিত ইউজার ও তাদের role পরিচালনা করুন।")}
          </p>
        </div>
      </header>

      {status && (
        <div className="mb-4">
          <StatusLine kind={status.kind}>{status.text}</StatusLine>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-3 mb-6">
        <StatTile label={tx("মোট ব্যবহারকারী")} value={users.length} tone="neutral" />
        <StatTile label={tx("প্রতিষ্ঠাতা")} value={users.filter((u) => ["admin", "founder"].includes(u.role)).length} tone="brand" />
        <StatTile label={tx("যাচাইকৃত")} value={users.filter((u) => u.is_verified).length} tone="success" />
      </div>

      <div className="space-y-3">
        {users.map((u) => (
          <Card key={u.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
          <CardBody>
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-tint text-sm font-bold text-brand">
                {(u.full_name ?? "?").charAt(0)}
              </span>
              <div>
                <p className="font-medium text-ink">
                  {u.full_name ?? tx("অজানা")}{" "}
                  {u.is_verified && <span className="text-success">✓</span>}
                </p>
                <p className="text-xs text-ink-3">
                  {tx("যোগদান")} {fmtDate(u.created_at, lang)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {/* Verify toggle */}
              <button
                onClick={() => toggleVerify(u.id, u.is_active, !u.is_verified)}
                disabled={busy || u.id === currentUserId}
                className={`btn-ghost px-2 py-1.5 text-xs ${u.is_verified ? "text-success" : "text-ink-3"}`}
              >
                <>{u.is_verified ? tx("যাচাইকৃত") : tx("অযাচাইকৃত")}</>
              </button>
              {/* Role selector — role changes are audited server-side. */}
              {u.role === "partner_org" ? (
                <span className="rounded-lg bg-surface-2 px-3 py-2 text-xs text-ink-2">
                  {tx("সহযোগী সংগঠন")}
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
                  className="input w-auto py-1.5 text-xs"
                >
                  {ROLES.map((r) => (
                    <option key={r.value} value={r.value}>
                      {tx(r.label)}
                    </option>
                  ))}
                </select>
              )}
              {/* ডোনারের ফোন দেখার বিশেষ অনুমতি — শুধু সক্রিয় মডারেটরের জন্য */}
              {u.role === "moderator" && u.is_active && (
                <button
                  type="button"
                  onClick={() => toggleContactPermission(u.id, !contactGrants[u.id], u.full_name)}
                  disabled={busy}
                  aria-pressed={!!contactGrants[u.id]}
                  title={tx(
                    "অনুমতি থাকলে এই মডারেটর ডোনারের ফোন নম্বর দেখতে পারবেন; প্রতিটি দেখা অডিট লগে থাকবে।",
                  )}
                  className={`btn-ghost px-2 py-1.5 text-xs ${
                    contactGrants[u.id] ? "text-success" : "text-ink-3"
                  }`}
                >
                  {contactGrants[u.id] ? tx("ফোন: অনুমতি আছে") : tx("ফোন: অনুমতি দিন")}
                </button>
              )}
            </div>
          </CardBody>
          </Card>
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
