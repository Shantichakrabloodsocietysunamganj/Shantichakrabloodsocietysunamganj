"use client";

// =============================================================
// সহযোগী সংগঠন ব্যবস্থাপনা (প্রতিষ্ঠাতা / সভাপতি)
//
// আগে `/admin/partners` পুরোনো `partners` টেবিল ব্যবহার করত — যার সঙ্গে
// কোনো প্রতিনিধি, দাতা-সীমানা বা RLS সংযোগ ছিল না। এখন পুরোটা নতুন
// `organizations` মডেলের ওপর: সংগঠন তৈরি, লোগো/নাম সম্পাদনা, সাসপেন্ড/
// পুনরায় চালু এবং প্রতিনিধি-সংখ্যা এক জায়গায়।
//
// নিরাপত্তা: প্রতিটি পরিবর্তন SECURITY DEFINER RPC দিয়ে যায়
//   create_partner_organization / update_organization_profile /
//   set_partner_organization_status — সবগুলোই `organizations.manage`
//   চেক করে, তাই UI বাইপাস করেও কিছু করা যায় না।
// =============================================================

import { useCallback, useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  Image as ImageIcon,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  Users,
  Droplet,
  ExternalLink,
} from "lucide-react";
import { useTr } from "@/lib/useLang";
import { dbErrorMessage } from "@/lib/dbError";
import { roleHas } from "@/lib/roles";
import { num } from "@/lib/format";
import AdminGate from "@/components/admin/AdminGate";
import { StatusLine, type StatusKind } from "@/components/ui/StatusLine";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { Card, CardBody } from "@/components/ui/Card";
import { SmartImage } from "@/components/ui/SmartImage";
import { FormField } from "@/components/ui/FormField";

type OrgRow = {
  org_id: string;
  org_name: string;
  org_slug: string;
  org_logo_url: string | null;
  org_status: "active" | "suspended";
  donor_count: number;
  rep_count: number;
  created_at: string;
};

/** "রেড ক্রিসেন্ট সোসাইটি" → "red-crescent" */
function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export default function AdminPartnerOrgsPage() {
  const { t: tx, lang } = useTr();
  const confirm = useConfirm();
  // Supabase ক্লায়েন্ট চাহিদা-অনুযায়ী লোড হয় — প্রথম স্ক্রিন আগে দেখা যায়।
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
  const [rows, setRows] = useState<OrgRow[]>([]);
  const [status, setStatus] = useState<{ kind: StatusKind; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const [form, setForm] = useState({ name: "", slug: "", logo_url: "" });
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<OrgRow | null>(null);
  const [editForm, setEditForm] = useState({ name: "", logo_url: "" });
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    const supabase = await getClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (!roleHas(profile?.role, "organizations.manage")) {
      setReady(true);
      return;
    }
    setAuthed(true);

    const { data, error } = await supabase.rpc("get_partner_org_summary");
    if (error) {
      setStatus({ kind: "error", text: dbErrorMessage(error, lang) });
    } else {
      setRows((data as OrgRow[]) ?? []);
    }
    setReady(true);
  }, [getClient, router, lang]);

  useEffect(() => {
    void load();
  }, [load]);

  const uploadLogo = async (file: File, target: "create" | "edit") => {
    setUploading(true);
    const body = new FormData();
    body.append("file", file);
    try {
      const response = await fetch("/api/upload", { method: "POST", body });
      const json = await response.json();
      if (!response.ok || !json?.url) {
        setStatus({ kind: "error", text: tx("লোগো আপলোড করা যায়নি।") });
        return;
      }
      if (target === "create") setForm((f) => ({ ...f, logo_url: json.url }));
      else setEditForm((f) => ({ ...f, logo_url: json.url }));
    } catch {
      setStatus({ kind: "error", text: tx("লোগো আপলোড করা যায়নি। ইন্টারনেট দেখুন।") });
    } finally {
      setUploading(false);
    }
  };

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    if (creating) return;
    const name = form.name.trim();
    const slug = (form.slug.trim() || slugify(name)).toLowerCase();
    if (name.length < 2) {
      setStatus({ kind: "error", text: tx("সংগঠনের নাম কমপক্ষে ২ অক্ষরের হতে হবে।") });
      return;
    }
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
      setStatus({
        kind: "error",
        text: tx("ঠিকানার অংশ (slug) শুধু ইংরেজি ছোট হাতের অক্ষর, সংখ্যা ও হাইফেন দিয়ে হবে।"),
      });
      return;
    }

    setCreating(true);
    setStatus(null);
    const supabase = await getClient();
    const { error } = await supabase.rpc("create_partner_organization", {
      p_name: name,
      p_slug: slug,
      p_logo_url: form.logo_url.trim() || null,
    });
    setCreating(false);
    if (error) {
      setStatus({ kind: "error", text: dbErrorMessage(error, lang) });
      return;
    }
    setStatus({ kind: "ok", text: tx("সহযোগী সংগঠন যোগ হয়েছে।") });
    setForm({ name: "", slug: "", logo_url: "" });
    await load();
  };

  const saveEdit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editing || busy) return;
    if (editForm.name.trim().length < 2) {
      setStatus({ kind: "error", text: tx("সংগঠনের নাম কমপক্ষে ২ অক্ষরের হতে হবে।") });
      return;
    }
    setBusy(editing.org_id);
    const supabase = await getClient();
    const { error } = await supabase.rpc("update_organization_profile", {
      p_org_id: editing.org_id,
      p_name: editForm.name.trim(),
      p_logo_url: editForm.logo_url.trim() || null,
    });
    setBusy(null);
    if (error) {
      setStatus({ kind: "error", text: dbErrorMessage(error, lang) });
      return;
    }
    setStatus({ kind: "ok", text: tx("সংগঠনের তথ্য সংরক্ষিত হয়েছে।") });
    setEditing(null);
    await load();
  };

  const toggleStatus = async (row: OrgRow) => {
    const suspend = row.org_status === "active";
    const ok = await confirm({
      title: suspend
        ? `${row.org_name} — ${tx("সাসপেন্ড করবেন?")}`
        : `${row.org_name} — ${tx("পুনরায় চালু করবেন?")}`,
      description: suspend
        ? tx(
            "সাসপেন্ড করলে এই সংগঠনের প্রতিনিধিরা লগইন করেও কোনো তথ্য দেখতে বা বদলাতে পারবেন না। তাদের দাতার রেকর্ড মুছে যাবে না।",
          )
        : tx("সংগঠনের প্রতিনিধিরা আবার নিজেদের দাতা তালিকা পরিচালনা করতে পারবেন।"),
      confirmLabel: suspend ? tx("সাসপেন্ড করুন") : tx("চালু করুন"),
      tone: suspend ? "danger" : "default",
    });
    if (!ok) return;

    setBusy(row.org_id);
    const supabase = await getClient();
    const { error } = await supabase.rpc("set_partner_organization_status", {
      p_org_id: row.org_id,
      p_status: suspend ? "suspended" : "active",
    });
    setBusy(null);
    if (error) {
      setStatus({ kind: "error", text: dbErrorMessage(error, lang) });
      return;
    }
    setStatus({
      kind: "ok",
      text: suspend ? tx("সংগঠন সাসপেন্ড করা হয়েছে।") : tx("সংগঠন পুনরায় চালু হয়েছে।"),
    });
    await load();
  };

  if (!ready) return <div className="card h-64 animate-pulse" />;
  if (!authed) return <AdminGate />;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-extrabold tracking-tight text-ink">
            <Building2 className="h-6 w-6 text-brand" aria-hidden="true" />
            {tx("সহযোগী সংগঠন")}
          </h1>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-ink-2">
            {tx(
              "প্রতিটি সংগঠন শুধু নিজের নাম, লোগো ও নিজের দাতা তালিকা পরিচালনা করতে পারে। আমাদের দাতা, সদস্য বা অর্থের হিসাব তারা দেখতে বা বদলাতে পারে না।",
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="btn-outline btn-sm min-h-11"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          {tx("রিফ্রেশ")}
        </button>
      </header>

      {status && <StatusLine kind={status.kind}>{status.text}</StatusLine>}

      {/* নতুন সংগঠন */}
      <Card>
      <CardBody className="space-y-3 p-5">
      <form onSubmit={create}>
        <h2 className="flex items-center gap-2 font-semibold text-ink">
          <Plus className="h-4 w-4 text-brand" aria-hidden="true" />
          {tx("নতুন সহযোগী সংগঠন")}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <FormField label={<>{tx("সংগঠনের নাম")} <span className="text-blood">*</span></>} htmlFor="org-name" required>
            <input
              id="org-name"
              className="input min-h-11"
              required
              maxLength={120}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder={tx("যেমন: স্বপ্ন সেবা সংস্থা")}
            />
          </FormField>
          <FormField label={tx("ঠিকানা (slug)")} htmlFor="org-slug" hint={tx("খালি রাখলে নাম থেকে তৈরি হবে। পরে বদলানো যাবে না।")}>
            <input
              id="org-slug"
              className="input min-h-11"
              maxLength={60}
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
              placeholder={slugify(form.name) || "swapno-seba"}
            />
          </FormField>
          <FormField label={tx("লোগো")} htmlFor="org-logo">
            <div className="flex items-center gap-2">
              {form.logo_url && (
                <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg">
                  <SmartImage src={form.logo_url} alt="" sizes="40px" className="object-contain" />
                </div>
              )}
              <label className="btn-outline btn-sm min-h-11 cursor-pointer">
                <ImageIcon className="h-4 w-4" aria-hidden="true" />
                {uploading ? tx("আপলোড…") : tx("ছবি")}
                <input
                  id="org-logo"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && uploadLogo(e.target.files[0], "create")}
                />
              </label>
            </div>
          </FormField>
          <div className="flex items-end">
            <button type="submit" disabled={creating} className="btn-primary min-h-11 w-full">
              {creating ? tx("যোগ হচ্ছে…") : tx("যোগ করুন")}
            </button>
          </div>
        </div>
      </form>
      </CardBody>
      </Card>

      {/* সম্পাদনা */}
      {editing && (
        <Card>
        <CardBody className="space-y-3 border-brand-200 p-5">
        <form onSubmit={saveEdit}>
          <h2 className="font-semibold text-ink">
            {tx("সম্পাদনা")} — {editing.org_name}
          </h2>
          <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
            <FormField label={tx("নাম")} htmlFor="org-edit-name">
              <input
                id="org-edit-name"
                className="input min-h-11"
                maxLength={120}
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
              />
            </FormField>
            <FormField label={tx("লোগো")} htmlFor="org-edit-logo">
              <label className="btn-outline btn-sm min-h-11 cursor-pointer">
                <ImageIcon className="h-4 w-4" aria-hidden="true" />
                {editForm.logo_url ? tx("বদলান") : tx("যোগ করুন")}
                <input
                  id="org-edit-logo"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && uploadLogo(e.target.files[0], "edit")}
                />
              </label>
            </FormField>
            <div className="flex items-end gap-2">
              <button
                type="submit"
                disabled={busy === editing.org_id}
                className="btn-primary min-h-11"
              >
                {tx("সংরক্ষণ")}
              </button>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="btn-ghost min-h-11"
              >
                {tx("বাতিল")}
              </button>
            </div>
          </div>
        </form>
        </CardBody>
        </Card>
      )}

      {/* তালিকা */}
      {rows.length === 0 ? (
        <Card className="p-10 text-center">
        <CardBody>
          <Building2 className="mx-auto h-6 w-6 text-ink-3" aria-hidden="true" />
          <p className="mt-3 font-medium text-ink">{tx("এখনো কোনো সহযোগী সংগঠন নেই।")}</p>
          <p className="mt-1 text-sm text-ink-3">
            {tx("উপরের ফর্ম দিয়ে প্রথম সংগঠন যোগ করুন, তারপর সদস্য ব্যবস্থাপনা থেকে প্রতিনিধি নির্ধারণ করুন।")}
          </p>
        </CardBody>
        </Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {rows.map((row) => (
            <Card key={row.org_id} className="p-4">
            <CardBody>
              <div className="flex items-start gap-3">
                {row.org_logo_url ? (
                  <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-surface-2 p-1">
                    <SmartImage src={row.org_logo_url} alt="" sizes="48px" className="object-contain" />
                  </div>
                ) : (
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-tint font-display text-lg font-bold text-on-tint">
                    {row.org_name.charAt(0)}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <h2 className="truncate font-semibold text-ink">{row.org_name}</h2>
                  <p className="truncate text-xs text-ink-3">/{row.org_slug}</p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-1 text-[11px] font-bold ${
                    row.org_status === "active"
                      ? "bg-success-50 text-success dark:bg-success-950 dark:text-success-300"
                      : "bg-blood-50 text-blood dark:bg-blood-950 dark:text-blood-300"
                  }`}
                >
                  {row.org_status === "active" ? tx("সক্রিয়") : tx("সাসপেন্ডেড")}
                </span>
              </div>

              <dl className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded-lg bg-surface-2 px-3 py-2">
                  <dt className="text-[11px] text-ink-3">{tx("দাতা")}</dt>
                  <dd className="flex items-center gap-1 font-bold text-ink">
                    <Droplet className="h-3.5 w-3.5 text-blood" aria-hidden="true" />
                    {num(row.donor_count, lang)}
                  </dd>
                </div>
                <div className="rounded-lg bg-surface-2 px-3 py-2">
                  <dt className="text-[11px] text-ink-3">{tx("প্রতিনিধি")}</dt>
                  <dd className="flex items-center gap-1 font-bold text-ink">
                    <Users className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                    {num(row.rep_count, lang)}
                  </dd>
                </div>
              </dl>

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditing(row);
                    setEditForm({ name: row.org_name, logo_url: row.org_logo_url ?? "" });
                  }}
                  className="btn-outline btn-sm min-h-11"
                >
                  {tx("সম্পাদনা")}
                </button>
                <button
                  type="button"
                  onClick={() => void toggleStatus(row)}
                  disabled={busy === row.org_id}
                  className={`btn-sm min-h-11 ${
                    row.org_status === "active" ? "btn-ghost text-blood" : "btn-primary"
                  }`}
                >
                  {row.org_status === "active" ? (
                    <>
                      <PauseCircle className="h-4 w-4" aria-hidden="true" />
                      {tx("সাসপেন্ড")}
                    </>
                  ) : (
                    <>
                      <PlayCircle className="h-4 w-4" aria-hidden="true" />
                      {tx("চালু করুন")}
                    </>
                  )}
                </button>
                <Link
                  href={`/dashboard/members?org=${row.org_id}`}
                  className="btn-ghost btn-sm min-h-11"
                >
                  <Users className="h-4 w-4" aria-hidden="true" />
                  {tx("প্রতিনিধি নির্ধারণ")}
                </Link>
              </div>
            </CardBody>
            </Card>
          ))}
        </div>
      )}

      <p className="flex items-start gap-2 text-xs leading-relaxed text-ink-3">
        <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {tx(
          "প্রতিনিধি নির্ধারণ করতে সদস্য ব্যবস্থাপনায় গিয়ে ব্যক্তিকে 'সহযোগী সংগঠন' পদ দিন এবং সংগঠন নির্বাচন করুন। সাসপেন্ড করা সংগঠনের প্রতিনিধি কোনো তথ্য পড়তে পারেন না — এটি ডেটাবেস স্তরেই বাধ্যতামূলক।",
        )}
      </p>
    </div>
  );
}
