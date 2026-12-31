"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { ListSkeleton } from "@/components/ui/Skeleton";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { roleHas } from "@/lib/roles";
import { useTr } from "@/lib/useLang";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { Callout } from "@/components/ui/Callout";
import { SmartImage } from "@/components/ui/SmartImage";
import { useSubmissionLock } from "@/lib/useSubmissionLock";
import { loadedMediaReferences, mediaTarget, sameMediaReference } from "@/lib/media-reference";
import AdminGate from "@/components/admin/AdminGate";

type Item = { id: string; url: string; source: string; label: string };
const CATS = ["all", "gallery", "donor", "blog", "event", "committee"] as const;
const CAT_LABEL: Record<string, string> = {
  all: "সব",
  gallery: "গ্যালারি",
  donor: "দাতা",
  blog: "ব্লগ",
  event: "ইভেন্ট",
  committee: "কমিটি",
};

export default function AdminMediaPage() {
  const { t: tx, en } = useTr();
  const confirm = useConfirm();
  const mutation = useSubmissionLock();
  const [mutationError, setMutationError] = useState("");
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
  const [items, setItems] = useState<Item[]>([]);
  const [cat, setCat] = useState<(typeof CATS)[number]>("all");
  const [indexIncomplete, setIndexIncomplete] = useState(false);
  const [preview, setPreview] = useState<Item | null>(null);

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

    const [g, d, b, e, c] = await Promise.all([
      supabase.from("gallery").select("id, image_url, title"),
      supabase.from("donors").select("id, photo_url, full_name"),
      supabase.from("blogs").select("id, cover_url, title"),
      supabase.from("events").select("id, cover_url, title"),
      supabase.from("committee_members").select("id, photo_url, name"),
    ]);

    setIndexIncomplete([g, d, b, e, c].some(result => !!result.error));
    const list: Item[] = [];
    (g.data ?? []).forEach(
      (x: any) =>
        x.image_url &&
        list.push({
          id: x.id,
          url: x.image_url,
          source: "gallery",
          label: x.title ?? "gallery",
        }),
    );
    (d.data ?? []).forEach(
      (x: any) =>
        x.photo_url &&
        list.push({
          id: x.id,
          url: x.photo_url,
          source: "donor",
          label: x.full_name,
        }),
    );
    (b.data ?? []).forEach(
      (x: any) =>
        x.cover_url &&
        list.push({
          id: x.id,
          url: x.cover_url,
          source: "blog",
          label: x.title,
        }),
    );
    (e.data ?? []).forEach(
      (x: any) =>
        x.cover_url &&
        list.push({
          id: x.id,
          url: x.cover_url,
          source: "event",
          label: x.title,
        }),
    );
    (c.data ?? []).forEach(
      (x: any) =>
        x.photo_url &&
        list.push({
          id: x.id,
          url: x.photo_url,
          source: "committee",
          label: x.name,
        }),
    );
    setItems(list);
    setReady(true);
  }, [getClient, router]);

  useEffect(() => {
    load();
  }, [load]);

  async function remove(it: Item) {
    if (!mutation.acquire()) return;
    setMutationError("");
    try {
      const supabase = await getClient();
      const target = mediaTarget(it.source);
      if (!target) throw new Error("Unsupported media source");
      const references = loadedMediaReferences(items, it.url);
      const ok = await confirm({
        title: en ? "Remove this media reference?" : "এই ছবির সংযোগ সরাবেন?",
        description: en
          ? `This URL has ${references} reference(s) in the loaded authorized index; this is not a complete site scan. Only this record is changed. The original file and other references are not deleted. Gallery removal deletes its listing row.`
          : `অনুমোদিত লোড-করা তালিকায় এই URL-এর ${references}টি সংযোগ আছে; এটি পুরো সাইটের পরীক্ষা নয়। শুধু এই রেকর্ড বদলাবে। মূল ফাইল বা অন্য সংযোগ মোছা হবে না। গ্যালারির ক্ষেত্রে তালিকার সারি মোছা হবে।`,
        confirmLabel: en ? "Remove reference" : "সংযোগ সরান",
        cancelLabel: en ? "Cancel" : "বাতিল",
        tone: "danger",
      });
      if (!ok) return;
      const result = target.column === null
        ? await supabase.from(target.table).delete().eq("id", it.id).select("id")
        : await supabase.from(target.table).update({ [target.column]: null }).eq("id", it.id).select("id");
      if (result.error || result.data?.length !== 1) throw new Error("Media update not confirmed");
      setItems(prev => prev.filter(item => !sameMediaReference(item, it)));
      setPreview(null);
    } catch {
      setMutationError(en ? "Removal was not confirmed. Refresh and check before retrying." : "সরানো নিশ্চিত করা যায়নি। আবার চেষ্টা করার আগে রিফ্রেশ করে যাচাই করুন।");
    } finally { mutation.release(); }
  }

  const filtered =
    cat === "all" ? items : items.filter((x) => x.source === cat);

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
      {indexIncomplete && <Callout tone="info">{en ? "Some media sources could not be loaded. The index and reference counts are incomplete." : "কিছু ছবির উৎস লোড করা যায়নি। তালিকা ও সংযোগের সংখ্যা অসম্পূর্ণ।"}</Callout>}
      {mutationError && <Callout tone="blood">{mutationError}</Callout>}
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
            {tx("মিডিয়া লাইব্রেরি")}
          </h1>
          <p className="text-sm text-ink-2">
            {tx("সাইটে ব্যবহৃত সব ছবি —")} {items.length} {tx("টি।")}
          </p>
        </div>
      </header>

      <div className="mb-5 flex flex-wrap gap-2">
        {CATS.map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${cat === c ? "bg-brand-600 text-white" : "bg-surface text-ink-2 ring-1 ring-line hover:bg-tint"}`}
          >
            {tx(CAT_LABEL[c])}{" "}
            {c !== "all" && `(${items.filter((x) => x.source === c).length})`}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="py-16 text-center text-sm text-ink-3">
          {tx("এই ক্যাটেগরিতে কোনো ছবি নেই।")}
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {filtered.map((it) => (
            <div
              key={it.source + it.id}
              className="group relative overflow-hidden rounded-xl ring-1 ring-line"
            >
              <div className="relative aspect-square w-full cursor-pointer" onClick={() => setPreview(it)}>
                <SmartImage src={it.url} alt={it.label} sizes="(max-width: 640px) 100vw, 25vw" className="h-full w-full object-cover" />
              </div>
              <span className="absolute left-1 top-1 rounded bg-black/60 px-1.5 py-0.5 text-xs font-medium text-white">
                {CAT_LABEL[it.source]}
              </span>
              <button
                onClick={() => remove(it)}
                className="absolute right-1 top-1 flex h-11 w-11 items-center justify-center rounded-lg bg-black/60 text-white transition"
                aria-label={tx("মুছুন")}
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Lightbox */}
      {preview && (
        <div
          onClick={() => setPreview(null)}
          className="fixed inset-0 z-panel flex items-center justify-center bg-black/80 p-4 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-full max-w-2xl"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={preview.url}
              alt={preview.label}
              className="max-h-[80vh] w-auto rounded-xl"
            />
            <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-surface p-3 text-sm">
              <span className="truncate text-ink">
                {preview.label}{" "}
                <span className="text-ink-3">
                  • {CAT_LABEL[preview.source]}
                </span>
              </span>
              <button
                onClick={() => remove(preview)}
                className="btn-ghost btn-sm text-xs text-blood"
              >
                {tx("মুছুন")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
