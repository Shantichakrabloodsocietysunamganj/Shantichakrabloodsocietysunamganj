"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { roleHas } from "@/lib/roles";
import { useTr } from "@/lib/useLang";
import { dbErrorMessage } from "@/lib/dbError";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import AdminGate from "@/components/admin/AdminGate";
import { Image as ImageIcon } from "lucide-react";

export default function AdminSettingsPage() {
  const { t: tx, lang } = useTr();
  const confirmDialog = useConfirm();
  const supabase = createClient();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);

  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [form, setForm] = useState({
    phone: "",
    email: "",
    address: "",
    facebook: "",
    whatsapp: "",
    hero_badge: "",
    hero_desc: "",
    mission: "",
    vision: "",
  });
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const [gallery, setGallery] = useState<any[]>([]);
  const [uploadingImg, setUploadingImg] = useState(false);

  const load = useCallback(async () => {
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

    const [s, g] = await Promise.all([
      supabase.from("site_settings").select("*").eq("id", 1).single(),
      supabase.from("gallery").select("*").order("created_at", { ascending: false }),
    ]);
    if (s.data) {
      setLogoUrl(s.data.logo_url ?? null);
      setForm({
        phone: s.data.phone ?? "",
        email: s.data.email ?? "",
        address: s.data.address ?? "",
        facebook: s.data.facebook ?? "",
        whatsapp: s.data.whatsapp ?? "",
        hero_badge: s.data.hero_badge ?? "",
        hero_desc: s.data.hero_desc ?? "",
        mission: s.data.mission ?? "",
        vision: s.data.vision ?? "",
      });
    }
    setGallery(g.data ?? []);
    setReady(true);
  }, [supabase, router]);

  useEffect(() => {
    load();
  }, [load]);

  async function uploadLogo(file: File) {
    setUploadingLogo(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "upload failed");
      const { error: saveError } = await supabase
        .from("site_settings")
        .update({ logo_url: json.url })
        .eq("id", 1);
      // আপলোড হয়েছে মানেই সেটিংস সেভ হয়েছে — এমন নয়। আপলোড ঠিক থাকলেও
      // এখানে ব্যর্থ হলে সাইট পুরোনো লোগোই দেখাত।
      if (saveError) throw saveError;
      setLogoUrl(json.url);
      setSavedMsg(true);
      setTimeout(() => setSavedMsg(false), 2500);
    } catch {
      await confirmDialog({
        variant: "alert",
        title: tx("লোগো আপলোডে সমস্যা হয়েছে"),
        description: tx("ছবিটি PNG বা JPG হতে হবে, ২ MB-এর কম।"),
        confirmLabel: tx("ঠিক আছে"),
      });
    } finally {
      setUploadingLogo(false);
    }
  }

  async function saveInfo(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaveError(null);
    // আগে যাচাই ছাড়াই "সংরক্ষিত হয়েছে" — ব্যর্থ হলে মিথ্যা নিশ্চয়তা
    const { error } = await supabase.from("site_settings").update(form).eq("id", 1);
    setSaving(false);
    if (error) {
      setSaveError(dbErrorMessage(error, lang));
      return;
    }
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 2500);
  }

  async function uploadGallery(files: FileList) {
    setUploadingImg(true);
    for (const file of Array.from(files)) {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (res.ok) {
        await supabase
          .from("gallery")
          .insert({ image_url: json.url, title: file.name.split(".")[0] });
      }
    }
    setUploadingImg(false);
    load();
  }

  async function deleteImage(id: string) {
    await supabase.from("gallery").delete().eq("id", id);
    load();
  }

  if (!ready) return <div className="py-16 text-center text-ink-3">{tx("লোড হচ্ছে…")}</div>;
  if (!authed)
    return (
      <AdminGate />
    );

  return (
    <div className="space-y-5">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
            {tx("⚙️ ওয়েবসাইট সেটিংস")}
          </h1>
          <p className="text-sm text-ink-2">
            {tx("এখান থেকে লোগো, যোগাযোগ ও গ্যালারি পরিবর্তন করুন।")}
          </p>
        </div>
        <div className="flex gap-2"></div>
      </header>

      {savedMsg && (
        <div className="mb-6 rounded-xl bg-success-50 dark:bg-success-950 p-3 text-sm font-medium text-success dark:text-success-300">
          {tx("✓ সংরক্ষিত হয়েছে")}
        </div>
      )}

      {saveError && (
        <p role="alert" className="mb-6 rounded-xl bg-blood-50 dark:bg-blood-950 p-3 text-sm font-medium text-blood dark:text-blood-300">
          {saveError}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Logo */}
        <section className="card p-6">
          <h2 className="font-semibold text-ink">{tx("লোগো")}</h2>
          <p className="mt-1 text-sm text-ink-2">{tx("সাইটের সব জায়গায় দেখাবে।")}</p>
          <div className="mt-4 flex items-center gap-4">
            <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl bg-surface-2 ring-1 ring-line">
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logoUrl} alt="logo" className="h-full w-full object-contain p-1" />
              ) : (
                <ImageIcon className="h-7 w-7 text-ink-3" aria-hidden />
              )}
            </div>
            <label className="btn-outline cursor-pointer">
              {uploadingLogo ? tx("আপলোড হচ্ছে…") : tx("লোগো আপলোড করুন")}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && uploadLogo(e.target.files[0])}
              />
            </label>
          </div>
        </section>

        {/* Contact info */}
        <section className="card p-6">
          <h2 className="font-semibold text-ink">{tx("যোগাযোগের তথ্য")}</h2>
          <p className="mt-1 text-sm text-ink-2">{tx("Footer-এ দেখাবে।")}</p>
          <form onSubmit={saveInfo} className="mt-4 space-y-3">
            <input
              className="input"
              placeholder={tx("ফোন")}
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
            <input
              className="input"
              placeholder={tx("ইমেইল")}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <input
              className="input"
              placeholder={tx("ঠিকানা")}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
            <input
              className="input"
              placeholder={tx("Facebook লিংক")}
              value={form.facebook}
              onChange={(e) => setForm({ ...form, facebook: e.target.value })}
            />
            <input
              className="input"
              placeholder={tx("WhatsApp লিংক")}
              value={form.whatsapp}
              onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
            />
            <button disabled={saving} className="btn-primary w-full">
              {saving ? tx("সংরক্ষণ হচ্ছে…") : tx("সংরক্ষণ করুন")}
            </button>
          </form>
        </section>
      </div>

      {/* Website Content */}
      <section className="card mt-6 p-6">
        <h2 className="font-semibold text-ink">{tx("ওয়েবসাইট কন্টেন্ট")}</h2>
        <p className="mt-1 text-sm text-ink-2">
          {tx("হিরো ব্যাজ, মিশন ও ভিশন টেক্সট পরিবর্তন করুন।")}
        </p>
        <form onSubmit={saveInfo} className="mt-4 space-y-3">
          <div>
            <label htmlFor="settings-hero-badge" className="label">{tx("হিরো ব্যাজ (badge)")}</label>
            <input
              id="settings-hero-badge"
              className="input"
              placeholder={tx("সিলেট বিভাগ জুড়ে...")}
              value={form.hero_badge}
              onChange={(e) => setForm({ ...form, hero_badge: e.target.value })}
            />
          </div>
          <div>
            <label htmlFor="settings-hero-desc" className="label">{tx("হিরো বর্ণনা")}</label>
            <textarea
              id="settings-hero-desc"
              className="input min-h-20"
              placeholder={tx("জরুরি মুহূর্তে...")}
              value={form.hero_desc}
              onChange={(e) => setForm({ ...form, hero_desc: e.target.value })}
            />
          </div>
          <div>
            <label htmlFor="settings-mission" className="label">{tx("মিশন")}</label>
            <textarea
              id="settings-mission"
              className="input min-h-20"
              value={form.mission}
              onChange={(e) => setForm({ ...form, mission: e.target.value })}
            />
          </div>
          <div>
            <label htmlFor="settings-vision" className="label">{tx("ভিশন")}</label>
            <textarea
              id="settings-vision"
              className="input min-h-20"
              value={form.vision}
              onChange={(e) => setForm({ ...form, vision: e.target.value })}
            />
          </div>
          <button disabled={saving} className="btn-primary">
            {saving ? tx("সংরক্ষণ হচ্ছে…") : tx("কন্টেন্ট সংরক্ষণ করুন")}
          </button>
        </form>
      </section>

      {/* Gallery */}
      <section className="card mt-6 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-ink">{tx("গ্যালারি")}</h2>
            <p className="mt-1 text-sm text-ink-2">
              {tx("রক্তদান শিবির, কর্মসূচি ও কার্যক্রমের ছবি।")}
            </p>
          </div>
          <label className="btn-primary cursor-pointer">
            {uploadingImg ? tx("আপলোড হচ্ছে…") : tx("+ ছবি যোগ করুন")}
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => e.target.files && uploadGallery(e.target.files)}
            />
          </label>
        </div>

        {gallery.length === 0 ? (
          <p className="mt-6 text-center text-sm text-ink-3">{tx("এখনো কোনো ছবি নেই।")}</p>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {gallery.map((img) => (
              <div
                key={img.id}
                className="group relative overflow-hidden rounded-xl ring-1 ring-line"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.image_url}
                  alt={img.title ?? ""}
                  className="aspect-square w-full object-cover"
                />
                <button
                  onClick={() => deleteImage(img.id)}
                  className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-lg bg-black/60 text-white opacity-0 transition group-hover:opacity-100"
                  aria-label={tx("মুছুন")}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
