"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { ListSkeleton } from "@/components/ui/Skeleton";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { roleHas } from "@/lib/roles";
import { useTr } from "@/lib/useLang";
import { useToast } from "@/components/Toast";
import { dbErrorMessage } from "@/lib/dbError";
import AdminGate from "@/components/admin/AdminGate";
import { Card, CardBody } from "@/components/ui/Card";
import { SmartImage } from "@/components/ui/SmartImage";
import { FormField } from "@/components/ui/FormField";

export default function AdminBlogPage() {
  const { t: tx, lang } = useTr();
  const toast = useToast();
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
  const [items, setItems] = useState<any[]>([]);
  const [form, setForm] = useState({
    title: "",
    excerpt: "",
    content: "",
    author: "",
  });
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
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
      .from("blogs")
      .select("*")
      .order("created_at", { ascending: false });
    setItems(data ?? []);
    setReady(true);
  }, [getClient, router]);

  useEffect(() => {
    load();
  }, [load]);

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function uploadCover(file: File) {
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const json = await res.json();
    if (res.ok) setCoverUrl(json.url);
    setUploading(false);
  }

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const supabase = await getClient();
    const { error } = await supabase
      .from("blogs")
      .insert({ ...form, cover_url: coverUrl, published: true });
    if (!error) {
      setForm({ title: "", excerpt: "", content: "", author: "" });
      setCoverUrl(null);
      load();
    } else {
      toast("error", dbErrorMessage(error as any, lang));
    }
  }
  async function remove(id: string) {
    const supabase = await getClient();
    await supabase.from("blogs").delete().eq("id", id);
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
          {tx("ব্লগ ব্যবস্থাপনা")}
        </h1>
      </header>

      <Card className="mb-6">
      <CardBody className="p-5">
      <form onSubmit={add}>
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label={tx("শিরোনাম")} htmlFor="blog-title" required>
          <input
            id="blog-title"
            className="input"
            placeholder={tx("শিরোনাম *")}
            required
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
          />
          </FormField>
          <FormField label={tx("লেখক")} htmlFor="blog-author">
          <input
            id="blog-author"
            className="input"
            placeholder={tx("লেখক")}
            value={form.author}
            onChange={(e) => set("author", e.target.value)}
          />
          </FormField>
        </div>
        <FormField label={tx("সারসংক্ষেপ")} htmlFor="blog-excerpt">
        <input
          id="blog-excerpt"
          className="input mt-3"
          placeholder={tx("সারসংক্ষেপ")}
          value={form.excerpt}
          onChange={(e) => set("excerpt", e.target.value)}
        />
        </FormField>
        <FormField label={tx("বিস্তারিত")} htmlFor="blog-content">
        <textarea
          id="blog-content"
          className="input mt-3 min-h-28"
          placeholder={tx("বিস্তারিত")}
          value={form.content}
          onChange={(e) => set("content", e.target.value)}
        />
        </FormField>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <label className="btn-outline cursor-pointer">
            {uploading
              ? tx("আপলোড…")
              : coverUrl
                ? tx("✓ কভার সেট")
                : tx("+ কভার ছবি")}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) =>
                e.target.files?.[0] && uploadCover(e.target.files[0])
              }
            />
          </label>
          <button className="btn-primary">{tx("পোস্ট প্রকাশ করুন")}</button>
        </div>
      </form>
      </CardBody>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((b) => (
          <Card key={b.id} className="overflow-hidden">
          <CardBody>
            {b.cover_url && (
              <div className="relative h-32 w-full overflow-hidden">
                <SmartImage src={b.cover_url} alt={b.title} sizes="(max-width: 640px) 100vw, 50vw" className="h-full w-full object-cover" />
              </div>
            )}
            <div className="p-4">
              <div className="flex items-start justify-between">
                <h2 className="font-semibold text-ink">{b.title}</h2>
                <button
                  onClick={() => remove(b.id)}
                  className="btn-ghost btn-sm text-xs text-blood"
                >
                  ✕
                </button>
              </div>
              {b.excerpt && (
                <p className="mt-1 text-xs text-ink-2 line-clamp-2">
                  {b.excerpt}
                </p>
              )}
            </div>
          </CardBody>
          </Card>
        ))}
        {items.length === 0 && (
          <p className="col-span-full text-center text-sm text-ink-3">
            {tx("কোনো পোস্ট নেই।")}
          </p>
        )}
      </div>
    </div>
  );
}
