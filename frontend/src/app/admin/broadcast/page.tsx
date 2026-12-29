"use client";

import { useEffect, useState, useCallback } from "react";
import { ListSkeleton } from "@/components/ui/Skeleton";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getBrowserClient } from "@/lib/supabase/lazy";
import { roleHas } from "@/lib/roles";
import { useToast } from "@/components/Toast";
import { useTr } from "@/lib/useLang";
import AdminGate from "@/components/admin/AdminGate";
import { Card, CardBody } from "@/components/ui/Card";
import { FormField } from "@/components/ui/FormField";

export default function AdminBroadcastPage() {
  const { t: tx } = useTr();
  const router = useRouter();
  const toast = useToast();
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [form, setForm] = useState({ title: "", body: "", type: "general" });
  const [sending, setSending] = useState(false);
  const [recent, setRecent] = useState<any[]>([]);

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
    if (!roleHas(prof?.role, "site.identity.manage")) {
      setReady(true);
      return;
    }
    setAuthed(true);
    const { data: r } = await supabase
      .from("notifications")
      .select("title, body, created_at")
      .order("created_at", { ascending: false })
      .limit(8);
    setRecent(r ?? []);
    setReady(true);
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  async function send(e: React.FormEvent) {
    const supabase = await getBrowserClient();
    e.preventDefault();
    setSending(true);
    // সব profile এর জন্য একটি করে notification insert
    const { data: profiles } = await supabase.from("profiles").select("id");
    const users = (profiles ?? []).map((p) => p.id);
    if (!users.length) {
      toast("info", tx("কোনো নিবন্ধিত ইউজার নেই"));
      setSending(false);
      return;
    }
    const rows = users.map((uid) => ({
      user_id: uid,
      title: form.title,
      body: form.body || null,
      type: form.type,
    }));
    const { error } = await supabase.from("notifications").insert(rows);
    setSending(false);
    if (error) {
      toast("error", tx("পাঠাতে সমস্যা হয়েছে"));
      return;
    }
    toast("success", `${users.length} ${tx("জনকে নোটিফিকেশন পাঠানো হয়েছে")}`);
    setForm({ title: "", body: "", type: "general" });
    load();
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
          {tx("নোটিফিকেশন প্রেরণ")}
        </h1>
      </header>

      <Card className="mb-6">
      <CardBody className="p-5">
      <form onSubmit={send}>
        <p className="mb-3 text-sm text-ink-2">
          {tx("এই বার্তাটি সমস্ত নিবন্ধিত ইউজারকে (in-app) পাঠানো হবে।")}
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label={tx("শিরোনাম")} htmlFor="bc-title" required>
          <input
            id="bc-title"
            className="input"
            placeholder={tx("শিরোনাম *")}
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
          </FormField>
          <FormField label={tx("প্রকার")} htmlFor="bc-type">
          <select
            id="bc-type"
            className="input"
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}
          >
            <option value="general">{tx("সাধারণ")}</option>
            <option value="emergency">{tx("জরুরি")}</option>
            <option value="event">{tx("ইভেন্ট")}</option>
          </select>
          </FormField>
        </div>
        <FormField label={tx("বিস্তারিত (ঐচ্ছিক)")} htmlFor="bc-body">
        <textarea
          id="bc-body"
          className="input mt-3"
          placeholder={tx("বিস্তারিত (ঐচ্ছিক)")}
          value={form.body}
          onChange={(e) => setForm({ ...form, body: e.target.value })}
        />
        </FormField>
        <button disabled={sending} className="btn-primary mt-3">
          {sending ? tx("পাঠানো হচ্ছে…") : tx("সবাইকে পাঠান")}
        </button>
      </form>
      </CardBody>
      </Card>

      <h2 className="mb-3 font-semibold text-ink">{tx("সাম্প্রতিক নোটিফিকেশন")}</h2>
      <div className="space-y-2">
        {recent.map((n, i) => (
          <Card key={i} className="p-3 text-sm">
          <CardBody>
            <p className="font-medium text-ink">{n.title}</p>
            {n.body && <p className="text-ink-2">{n.body}</p>}
          </CardBody>
          </Card>
        ))}
        {recent.length === 0 && <p className="text-sm text-ink-3">{tx("কোনো নোটিফিকেশন নেই।")}</p>}
      </div>
    </div>
  );
}
