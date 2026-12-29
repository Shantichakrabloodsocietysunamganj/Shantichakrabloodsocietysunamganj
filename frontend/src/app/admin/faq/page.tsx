"use client";

import { useEffect, useState, useCallback } from "react";
import { ListSkeleton } from "@/components/ui/Skeleton";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getBrowserClient } from "@/lib/supabase/lazy";
import { roleHas } from "@/lib/roles";
import { logActivity } from "@/lib/activity";
import { useTr } from "@/lib/useLang";
import { useToast } from "@/components/Toast";
import { dbErrorMessage } from "@/lib/dbError";
import AdminGate from "@/components/admin/AdminGate";
import { Card, CardBody } from "@/components/ui/Card";
import { FormField } from "@/components/ui/FormField";

export default function AdminFaqPage() {
  const { t: tx, lang } = useTr();
  const toast = useToast();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [items, setItems] = useState<any[]>([]);
  const [form, setForm] = useState({ question: "", answer: "", order: 0 });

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
    if (!roleHas(prof?.role, "content.manage")) {
      setReady(true);
      return;
    }
    setAuthed(true);
    const { data } = await supabase.from("faqs").select("*").order("order", { ascending: true });
    setItems(data ?? []);
    setReady(true);
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  async function add(e: React.FormEvent) {
    const supabase = await getBrowserClient();
    e.preventDefault();
    const { error } = await supabase.from("faqs").insert(form);
    if (!error) {
      logActivity(tx("FAQ যোগ করেছেন"), form.question);
      setForm({ question: "", answer: "", order: 0 });
      load();
    } else {
      toast("error", dbErrorMessage(error as any, lang));
    }
  }

  async function remove(id: string, q: string) {
    const supabase = await getBrowserClient();
    await supabase.from("faqs").delete().eq("id", id);
    logActivity(tx("FAQ মুছেছেন"), q);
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
          {tx("❓ FAQ ব্যবস্থাপনা")}
        </h1>
      </header>

      <Card className="mb-6">
      <CardBody className="p-5">
      <form onSubmit={add}>
        <h2 className="mb-3 font-semibold text-ink">{tx("নতুন প্রশ্ন যোগ করুন")}</h2>
        <FormField label={tx("প্রশ্ন")} htmlFor="faq-q" required>
        <input
          id="faq-q"
          className="input mb-3"
          placeholder={tx("প্রশ্ন *")}
          required
          value={form.question}
          onChange={(e) => setForm({ ...form, question: e.target.value })}
        />
        </FormField>
        <FormField label={tx("উত্তর")} htmlFor="faq-a" required>
        <textarea
          id="faq-a"
          className="input mb-3"
          placeholder={tx("উত্তর *")}
          required
          value={form.answer}
          onChange={(e) => setForm({ ...form, answer: e.target.value })}
        />
        </FormField>
        <div className="flex items-center gap-3">
          <FormField label={tx("ক্রম")} htmlFor="faq-order">
          <input
            id="faq-order"
            type="number"
            className="input w-32"
            placeholder={tx("ক্রম")}
            value={form.order}
            onChange={(e) => setForm({ ...form, order: Number(e.target.value) })}
          />
          </FormField>
          <button className="btn-primary">{tx("যোগ করুন")}</button>
        </div>
      </form>
      </CardBody>
      </Card>

      <div className="space-y-3">
        {items.map((f) => (
          <Card key={f.id} className="p-4">
          <CardBody>
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1">
                <p className="font-semibold text-ink">{f.question}</p>
                <p className="mt-1 text-sm text-ink-2">{f.answer}</p>
              </div>
              <button
                onClick={() => remove(f.id, f.question)}
                className="btn-ghost btn-sm text-xs text-blood shrink-0"
              >
                ✕
              </button>
            </div>
          </CardBody>
          </Card>
        ))}
        {items.length === 0 && (
          <p className="text-center text-sm text-ink-3">
            {tx("এখনো কোনো FAQ নেই। উপরের ফর্ম থেকে যোগ করুন।")}
          </p>
        )}
      </div>
    </div>
  );
}
