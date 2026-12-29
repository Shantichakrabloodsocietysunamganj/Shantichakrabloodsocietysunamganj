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
import { MessageSquare } from "lucide-react";
import { Card, CardBody } from "@/components/ui/Card";
import { FormField } from "@/components/ui/FormField";

export default function AdminTestimonialsPage() {
  const { t: tx, lang } = useTr();
  const toast = useToast();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [items, setItems] = useState<any[]>([]);
  const [form, setForm] = useState({
    name: "",
    role: "",
    message: "",
    rating: 5,
  });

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
    const { data } = await supabase
      .from("testimonials")
      .select("*")
      .order("created_at", { ascending: false });
    setItems(data ?? []);
    setReady(true);
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  async function add(e: React.FormEvent) {
    const supabase = await getBrowserClient();
    e.preventDefault();
    const { error } = await supabase
      .from("testimonials")
      .insert({ ...form, approved: true });
    if (!error) {
      setForm({ name: "", role: "", message: "", rating: 5 });
      load();
    } else {
      toast("error", dbErrorMessage(error as any, lang));
    }
  }

  async function toggle(id: string, val: boolean) {
    const supabase = await getBrowserClient();
    await supabase.from("testimonials").update({ approved: val }).eq("id", id);
    load();
  }
  async function remove(id: string) {
    const supabase = await getBrowserClient();
    await supabase.from("testimonials").delete().eq("id", id);
    load();
  }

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
        <h1 className="flex items-center gap-2 font-display text-2xl font-bold tracking-tight text-ink">
          <MessageSquare className="h-6 w-6 text-brand" aria-hidden />
          Testimonials
        </h1>
      </header>

      <Card className="mb-6">
      <CardBody className="p-5">
      <form onSubmit={add}>
        <h2 className="mb-3 font-semibold text-ink">
          {tx("নতুন testimonial যোগ করুন")}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label={tx("নাম")} htmlFor="testi-name" required>
          <input
            id="testi-name"
            className="input"
            placeholder={tx("নাম")}
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          </FormField>
          <FormField label={tx("ভূমিকা")} htmlFor="testi-role">
          <input
            id="testi-role"
            className="input"
            placeholder={tx("ভূমিকা (যেমন: রোগীর স্বজন)")}
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
          />
          </FormField>
        </div>
        <FormField label={tx("মন্তব্য")} htmlFor="testi-msg" required>
        <textarea
          id="testi-msg"
          className="input mt-3"
          placeholder={tx("মন্তব্য")}
          required
          value={form.message}
          onChange={(e) => setForm({ ...form, message: e.target.value })}
        />
        </FormField>
        <div className="mt-3 flex items-center gap-3">
          <FormField label={tx("রেটিং")} htmlFor="testimonials-rating">
          <select
            id="testimonials-rating"
            className="input w-auto"
            value={form.rating}
            onChange={(e) =>
              setForm({ ...form, rating: Number(e.target.value) })
            }
          >
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n} ★
              </option>
            ))}
          </select>
          </FormField>
          <button className="btn-primary">{tx("যোগ করুন")}</button>
        </div>
      </form>
      </CardBody>
      </Card>

      <div className="space-y-3">
        {items.map((t) => (
          <Card key={t.id} className="p-4">
          <CardBody>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-ink">
                  {t.name}{" "}
                  <span className="text-amber-500 text-xs">
                    {"★".repeat(t.rating ?? 5)}
                  </span>
                </p>
                <p className="text-sm text-ink-2">{t.message}</p>
              </div>
              <div className="flex shrink-0 gap-2">
                <button
                  onClick={() => toggle(t.id, !t.approved)}
                  className={`btn-ghost px-2 py-1 text-xs ${t.approved ? "text-success" : "text-ink-3"}`}
                >
                  {t.approved ? tx("✓ প্রকাশিত") : tx("অপ্রকাশিত")}
                </button>
                <button
                  onClick={() => remove(t.id)}
                  className="btn-ghost btn-sm text-xs text-blood"
                >
                  ✕
                </button>
              </div>
            </div>
          </CardBody>
          </Card>
        ))}
        {items.length === 0 && (
          <p className="text-center text-sm text-ink-3">
            {tx("কোনো testimonial নেই।")}
          </p>
        )}
      </div>
    </div>
  );
}
