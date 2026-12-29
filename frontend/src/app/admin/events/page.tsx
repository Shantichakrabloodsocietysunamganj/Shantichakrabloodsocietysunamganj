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
import { shortDate } from "@/lib/format";
import AdminGate from "@/components/admin/AdminGate";
import { MapPin } from "lucide-react";
import { Card, CardBody } from "@/components/ui/Card";
import { FormField } from "@/components/ui/FormField";

export default function AdminEventsPage() {
  const { t: tx, lang } = useTr();
  const toast = useToast();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [items, setItems] = useState<any[]>([]);
  const [form, setForm] = useState({
    title: "",
    location: "",
    event_date: "",
    description: "",
    status: "upcoming",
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
      .from("events")
      .select("*")
      .order("event_date", { ascending: false });
    setItems(data ?? []);
    setReady(true);
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function add(e: React.FormEvent) {
    const supabase = await getBrowserClient();
    e.preventDefault();
    const { error } = await supabase.from("events").insert(form);
    if (!error) {
      setForm({
        title: "",
        location: "",
        event_date: "",
        description: "",
        status: "upcoming",
      });
      load();
    } else {
      toast("error", dbErrorMessage(error as any, lang));
    }
  }
  async function remove(id: string) {
    const supabase = await getBrowserClient();
    await supabase.from("events").delete().eq("id", id);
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
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
          {tx("ইভেন্ট ব্যবস্থাপনা")}
        </h1>
      </header>

      <Card className="mb-6">
      <CardBody className="p-5">
      <form onSubmit={add}>
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label={tx("ইভেন্টের নাম")} htmlFor="ev-title" required>
          <input
            id="ev-title"
            className="input"
            placeholder={tx("ইভেন্টের নাম *")}
            required
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
          />
          </FormField>
          <FormField label={tx("স্থান")} htmlFor="ev-location">
          <input
            id="ev-location"
            className="input"
            placeholder={tx("স্থান")}
            value={form.location}
            onChange={(e) => set("location", e.target.value)}
          />
          </FormField>
          <FormField label={tx("তারিখ")} htmlFor="ev-date" required>
          <input
            id="ev-date"
            type="date"
            className="input"
            required
            value={form.event_date}
            onChange={(e) => set("event_date", e.target.value)}
          />
          </FormField>
          <FormField label={tx("অবস্থা")} htmlFor="ev-status">
          <select
            id="ev-status"
            className="input"
            value={form.status}
            onChange={(e) => set("status", e.target.value)}
          >
            <option value="upcoming">{tx("আসন্ন")}</option>
            <option value="ongoing">{tx("চলমান")}</option>
            <option value="completed">{tx("সম্পন্ন")}</option>
          </select>
          </FormField>
        </div>
        <FormField label={tx("বিবরণ")} htmlFor="ev-desc">
        <textarea
          id="ev-desc"
          className="input mt-3"
          placeholder={tx("বিবরণ")}
          value={form.description}
          onChange={(e) => set("description", e.target.value)}
        />
        </FormField>
        <button className="btn-primary mt-3">{tx("যোগ করুন")}</button>
      </form>
      </CardBody>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((e) => (
          <Card key={e.id} className="p-5">
          <CardBody>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-bold text-brand">
                  {shortDate(e.event_date, lang)}
                </p>
                <h2 className="font-semibold text-ink">{e.title}</h2>
                {e.location && (
                  <p className="flex items-center gap-1 text-xs text-ink-2"><MapPin className="h-3 w-3 shrink-0" aria-hidden />{e.location}</p>
                )}
              </div>
              <button
                onClick={() => remove(e.id)}
                className="btn-ghost btn-sm text-xs text-blood"
              >
                ✕
              </button>
            </div>
          </CardBody>
          </Card>
        ))}
        {items.length === 0 && (
          <p className="col-span-full text-center text-sm text-ink-3">
            {tx("কোনো ইভেন্ট নেই।")}
          </p>
        )}
      </div>
    </div>
  );
}
