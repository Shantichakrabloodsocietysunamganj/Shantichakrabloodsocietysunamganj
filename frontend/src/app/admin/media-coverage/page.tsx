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
import { fmtDate } from "@/lib/format";
import AdminGate from "@/components/admin/AdminGate";
import { Newspaper } from "lucide-react";
import { Card, CardBody } from "@/components/ui/Card";
import { SmartImage } from "@/components/ui/SmartImage";
import { FormField } from "@/components/ui/FormField";

export default function AdminMediaCoveragePage() {
  const { t: tx, lang } = useTr();
  const toast = useToast();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [items, setItems] = useState<any[]>([]);
  const [form, setForm] = useState({
    title: "",
    source: "",
    url: "",
    summary: "",
    thumbnail: "",
    published_date: "",
    category: "online",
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
    if (!roleHas(prof?.role, "content.manage")) {
      setReady(true);
      return;
    }
    setAuthed(true);
    const { data } = await supabase
      .from("media_coverage")
      .select("*")
      .order("published_date", { ascending: false, nullsFirst: false });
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
    const { error } = await supabase.from("media_coverage").insert({
      title: form.title,
      source: form.source,
      url: form.url || null,
      summary: form.summary || null,
      thumbnail: form.thumbnail || null,
      category: form.category,
      published_date: form.published_date || null,
    });
    setSaving(false);
    if (!error) {
      setForm({
        title: "",
        source: "",
        url: "",
        summary: "",
        thumbnail: "",
        published_date: "",
        category: "online",
      });
      load();
    } else {
      toast("error", dbErrorMessage(error as any, lang));
    }
  }
  async function remove(id: string) {
    const supabase = await getBrowserClient();
    await supabase.from("media_coverage").delete().eq("id", id);
    load();
  }
  async function uploadThumb(file: File) {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const json = await res.json();
    if (res.ok) setForm((f) => ({ ...f, thumbnail: json.url }));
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
          {tx("মিডিয়া কভারেজ")}
        </h1>
      </header>

      <Card className="mb-6">
      <CardBody className="space-y-3 p-5">
      <form onSubmit={add}>
        <h2 className="font-semibold text-ink">{tx("নতুন কভারেজ যোগ করুন")}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label={tx("শিরোনাম")} htmlFor="mc-title" required>
          <input
            id="mc-title"
            className="input"
            placeholder={tx("শিরোনাম *")}
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
          </FormField>
          <FormField label={tx("সোর্স")} htmlFor="mc-source" required>
          <input
            id="mc-source"
            className="input"
            placeholder={tx("সোর্স (Online Sylhet…) *")}
            required
            value={form.source}
            onChange={(e) => setForm({ ...form, source: e.target.value })}
          />
          </FormField>
          <FormField label={tx("লিংক")} htmlFor="mc-url">
          <input
            id="mc-url"
            className="input"
            placeholder={tx("লিংক (URL)")}
            value={form.url}
            onChange={(e) => setForm({ ...form, url: e.target.value })}
          />
          </FormField>
          <FormField label={tx("প্রকাশনা তারিখ")} htmlFor="mc-date">
          <input
            id="mc-date"
            type="date"
            className="input"
            value={form.published_date}
            onChange={(e) =>
              setForm({ ...form, published_date: e.target.value })
            }
          />
          </FormField>
        </div>
        <FormField label={tx("সারসংক্ষেপ")} htmlFor="mc-summary">
        <textarea
          id="mc-summary"
          className="input min-h-20"
          placeholder={tx("সারসংক্ষেপ")}
          value={form.summary}
          onChange={(e) => setForm({ ...form, summary: e.target.value })}
        />
        </FormField>
        <div className="flex flex-wrap items-center gap-3">
          {form.thumbnail && (
            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg">
              <SmartImage src={form.thumbnail} alt="" sizes="48px" className="object-cover" />
            </div>
          )}
          <label className="btn-outline cursor-pointer text-sm">
            {form.thumbnail ? tx("✓ থাম্বনেইল") : tx("+ থাম্বনেইল")}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) =>
                e.target.files?.[0] && uploadThumb(e.target.files[0])
              }
            />
          </label>
          <select
            className="input w-auto text-sm"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
          >
            <option value="online">{tx("অনলাইন নিউজ")}</option>
            <option value="tv">TV</option>
            <option value="press_release">{tx("প্রেস রিলিজ")}</option>
            <option value="social">{tx("সোশ্যাল মিডিয়া")}</option>
          </select>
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
            {tx("এখনো কোনো কভারেজ যোগ করা হয়নি।")}
          </p>
        )}
        {items.map((m) => (
          <Card key={m.id} className="flex items-center gap-4 p-4">
          <CardBody>
            {m.thumbnail ? (
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg">
                <SmartImage src={m.thumbnail} alt="" sizes="56px" className="object-cover" />
              </div>
            ) : (
              <span className="flex h-14 w-14 items-center justify-center rounded-lg bg-tint text-brand">
                <Newspaper className="h-5 w-5" aria-hidden />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-ink">{m.title}</p>
              <p className="text-xs text-ink-3">
                {m.source}{" "}
                {m.published_date ? `• ${fmtDate(m.published_date, lang)}` : ""}
              </p>
            </div>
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
