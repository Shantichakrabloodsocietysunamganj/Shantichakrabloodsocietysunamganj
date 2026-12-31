"use client";

import { useEffect, useState, useCallback } from "react";
import { ListSkeleton } from "@/components/ui/Skeleton";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getBrowserClient } from "@/lib/supabase/lazy";
import { roleHas } from "@/lib/roles";
import { useTr } from "@/lib/useLang";
import { useToast } from "@/components/Toast";
import { dbErrorMessage } from "@/lib/dbError";
import AdminGate from "@/components/admin/AdminGate";
import { Card, CardBody } from "@/components/ui/Card";
import { SmartImage } from "@/components/ui/SmartImage";
import { FormField } from "@/components/ui/FormField";

export default function AdminDonationMethodsPage() {
  const { t: tx, lang } = useTr();
  const toast = useToast();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [items, setItems] = useState<any[]>([]);
  const [form, setForm] = useState({
    method_name: "",
    account_number: "",
    account_type: "",
    instructions: "",
    logo_url: "",
    qr_url: "",
    is_active: true,
  });
  const [saving, setSaving] = useState(false);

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
    if (!roleHas(prof?.role, "finance.read")) {
      setReady(true);
      return;
    }
    setAuthed(true);
    const { data } = await supabase
      .from("donation_methods")
      .select("*")
      .order("order", { ascending: true });
    setItems(data ?? []);
    setReady(true);
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  async function add(e: React.FormEvent) {
    const supabase = await getBrowserClient();
    e.preventDefault();
    setSaving(true);
    const { error } = await supabase.from("donation_methods").insert({
      method_name: form.method_name,
      account_number: form.account_number,
      account_type: form.account_type || null,
      instructions: form.instructions || null,
      logo_url: form.logo_url || null,
      qr_url: form.qr_url || null,
      is_active: form.is_active,
    });
    setSaving(false);
    if (!error) {
      setForm({
        method_name: "",
        account_number: "",
        account_type: "",
        instructions: "",
        logo_url: "",
        qr_url: "",
        is_active: true,
      });
      load();
    } else {
      toast("error", dbErrorMessage(error as any, lang));
    }
  }
  async function remove(id: string) {
    const supabase = await getBrowserClient();
    await supabase.from("donation_methods").delete().eq("id", id);
    load();
  }
  async function toggle(id: string, val: boolean) {
    const supabase = await getBrowserClient();
    await supabase.from("donation_methods").update({ is_active: val }).eq("id", id);
    load();
  }
  async function uploadImg(file: File, field: "logo_url" | "qr_url") {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const json = await res.json();
    if (res.ok) setForm((f) => ({ ...f, [field]: json.url }));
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
          {tx("ডোনেশন মেথড")}
        </h1>
      </header>

      <Card className="mb-6">
      <CardBody className="space-y-3 p-5">
      <form onSubmit={add}>
        <h2 className="font-semibold text-ink">{tx("নতুন পেমেন্ট মেথড")}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label={tx("মেথড নাম")} htmlFor="dm-name" required>
          <input
            id="dm-name"
            className="input"
            placeholder={tx("মেথড নাম (bKash…) *")}
            required
            value={form.method_name}
            onChange={(e) => setForm({ ...form, method_name: e.target.value })}
          />
          </FormField>
          <FormField label={tx("অ্যাকাউন্ট নম্বর")} htmlFor="dm-acct" required>
          <input
            id="dm-acct"
            className="input"
            placeholder={tx("অ্যাকাউন্ট নম্বর *")}
            required
            value={form.account_number}
            onChange={(e) => setForm({ ...form, account_number: e.target.value })}
          />
          </FormField>
          <FormField label={tx("অ্যাকাউন্ট টাইপ")} htmlFor="dm-type">
          <input
            id="dm-type"
            className="input"
            placeholder={tx("অ্যাকাউন্ট টাইপ (Personal/Merchant)")}
            value={form.account_type}
            onChange={(e) => setForm({ ...form, account_type: e.target.value })}
          />
          </FormField>
          <FormField label={tx("নির্দেশনা")} htmlFor="dm-instr">
          <input
            id="dm-instr"
            className="input"
            placeholder={tx("নির্দেশনা")}
            value={form.instructions}
            onChange={(e) => setForm({ ...form, instructions: e.target.value })}
          />
          </FormField>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {form.logo_url && (
            <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg">
              <SmartImage src={form.logo_url} alt="" sizes="40px" className="object-cover" />
            </div>
          )}
          <label className="btn-outline cursor-pointer text-sm">
            {form.logo_url ? tx("✓ লোগো") : tx("+ লোগো")}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && uploadImg(e.target.files[0], "logo_url")}
            />
          </label>
          {form.qr_url && (
            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded">
              <SmartImage src={form.qr_url} alt="" sizes="48px" className="object-contain" />
            </div>
          )}
          <label className="btn-outline cursor-pointer text-sm">
            {form.qr_url ? tx("✓ QR") : tx("+ QR কোড")}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && uploadImg(e.target.files[0], "qr_url")}
            />
          </label>
          <label className="flex items-center gap-2 text-sm font-medium text-ink">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
            />
            {tx("সক্রিয়")}
          </label>
          <button disabled={saving} className="btn-primary">
            {saving ? tx("যোগ হচ্ছে…") : tx("যোগ করুন")}
          </button>
        </div>
      </form>
      </CardBody>
      </Card>

      <div className="space-y-3">
        {items.length === 0 && (
          <p className="text-center text-sm text-ink-3">
            {tx("এখনো কোনো পেমেন্ট মেথড যোগ করা হয়নি।")}
          </p>
        )}
        {items.map((m) => (
          <Card key={m.id} className="flex items-center gap-4 p-4">
          <CardBody>
            <div className="min-w-0 flex-1">
              <p className="font-medium text-ink">
                {m.method_name}{" "}
                <span
                  className={`ml-2 rounded-full px-2 py-0.5 text-xs font-bold ${m.is_active ? "bg-success-100 dark:bg-success-950 text-success dark:text-success-300" : "bg-surface-3 text-ink-3"}`}
                >
                  {m.is_active ? tx("সক্রিয়") : tx("বন্ধ")}
                </span>
              </p>
              <p className="text-xs text-ink-3">
                {m.account_number} {m.account_type ? `• ${m.account_type}` : ""}
              </p>
            </div>
            <button onClick={() => toggle(m.id, !m.is_active)} className="btn-ghost btn-sm text-xs">
              {m.is_active ? tx("বন্ধ করুন") : tx("চালু করুন")}
            </button>
            <button
              onClick={() => remove(m.id)}
              className="btn-ghost btn-sm text-xs text-blood"
            >
              ✕
            </button>
          </CardBody>
          </Card>
        ))}
      </div>
    </div>
  );
}
