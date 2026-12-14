"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { roleHas } from "@/lib/roles";
import { useTr } from "@/lib/useLang";
import { dbErrorMessage } from "@/lib/dbError";
import { normalizeGa4MeasurementId } from "@/lib/analytics-consent";
import AdminGate from "@/components/admin/AdminGate";
import { Search } from "lucide-react";

export default function AdminSeoPage() {
  const { t: tx, lang } = useTr();
  const supabase = createClient();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [form, setForm] = useState({
    meta_title: "",
    meta_description: "",
    meta_keywords: "",
    ga_id: "",
  });
  const [ogImage, setOgImage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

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
    const { data: s } = await supabase
      .from("site_settings")
      .select("meta_title,meta_description,meta_keywords,og_image,ga_id")
      .eq("id", 1)
      .single();
    if (s) {
      setForm({
        meta_title: s.meta_title ?? "",
        meta_description: s.meta_description ?? "",
        meta_keywords: s.meta_keywords ?? "",
        ga_id: s.ga_id ?? "",
      });
      setOgImage(s.og_image ?? null);
    }
    setReady(true);
  }, [supabase, router]);

  useEffect(() => {
    load();
  }, [load]);

  async function uploadOg(file: File) {
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const json = await res.json();
    if (res.ok) setOgImage(json.url);
    setUploading(false);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaveError(null);
    const gaId = normalizeGa4MeasurementId(form.ga_id);
    if (form.ga_id.trim() && !gaId) {
      setSaveError(
        lang === "en"
          ? "Enter a valid GA4 ID in the format G- followed by 10 letters or numbers."
          : "সঠিক GA4 ID দিন: G- এর পরে ১০টি ইংরেজি অক্ষর বা সংখ্যা।",
      );
      setSaving(false);
      return;
    }
    // আগে ফলাফল না দেখেই "সংরক্ষিত হয়েছে" দেখানো হতো — RLS বা নেটওয়ার্ক
    // ব্যর্থ হলেও সবুজ বার্তা আসত, অথচ কিছুই সেভ হতো না।
    const { error } = await supabase
      .from("site_settings")
      .update({ ...form, ga_id: gaId ?? "", og_image: ogImage })
      .eq("id", 1);
    setSaving(false);
    if (error) {
      setSaveError(dbErrorMessage(error, lang));
      return;
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  if (!ready) return <div className="py-16 text-center text-ink-3">{tx("লোড হচ্ছে…")}</div>;
  if (!authed)
    return (
      <AdminGate />
    );

  return (
    <div className="space-y-5">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-bold tracking-tight text-ink">
            <Search className="h-6 w-6 text-brand" aria-hidden />SEO Settings
          </h1>
          <p className="text-sm text-ink-2">
            Search engine optimization — meta tags, keywords, analytics।
          </p>
        </div>
      </header>

      {saved && (
        <div className="mb-6 rounded-xl bg-success-50 dark:bg-success-950 p-3 text-sm font-medium text-success dark:text-success-300">
          {tx("✓ সংরক্ষিত হয়েছে")}
        </div>
      )}

      {saveError && (
        <p role="alert" className="mb-6 rounded-xl bg-blood-50 dark:bg-blood-950 p-3 text-sm font-medium text-blood dark:text-blood-300">
          {saveError}
        </p>
      )}

      <form onSubmit={save} className="card p-6 space-y-4">
        <div>
          <label htmlFor="seo-meta-title" className="label">{tx("মেটা টাইটেল")}</label>
          <input
            id="seo-meta-title"
            className="input"
            placeholder="Shantichakra Blood Society | Donate Blood, Save Lives"
            value={form.meta_title}
            onChange={(e) => setForm({ ...form, meta_title: e.target.value })}
          />
          <p className="mt-1 text-xs text-ink-3">
            {tx("খালি রাখলে ডিফল্ট ব্যবহার হবে। ৫০-৬০ অক্ষর আদর্শ।")}
          </p>
        </div>
        <div>
          <label htmlFor="seo-meta-description" className="label">{tx("মেটা বর্ণনা")}</label>
          <textarea
            id="seo-meta-description"
            className="input min-h-20"
            placeholder={tx("স্বেচ্ছাসেবী রক্তদান নেটওয়ার্ক — সিলেট বিভাগ...")}
            value={form.meta_description}
            onChange={(e) => setForm({ ...form, meta_description: e.target.value })}
          />
          <p className="mt-1 text-xs text-ink-3">
            {tx("১৫০-১৬০ অক্ষর আদর্শ। Google সার্চে দেখায়।")}
          </p>
        </div>
        <div>
          <label htmlFor="seo-meta-keywords" className="label">{tx("মেটা কীওয়ার্ড (কমা দিয়ে আলাদা)")}</label>
          <input
            id="seo-meta-keywords"
            className="input"
            placeholder={tx("রক্তদান, blood donation, Sylhet, Sunamganj")}
            value={form.meta_keywords}
            onChange={(e) => setForm({ ...form, meta_keywords: e.target.value })}
          />
        </div>
        <div>
          <span id="seo-og-label" className="label">
            Open Graph Image (Social Share)
          </span>
          <div className="flex items-center gap-4">
            {ogImage && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={ogImage} alt="OG" className="h-16 w-16 rounded-lg object-cover" />
            )}
            <label className="btn-outline cursor-pointer" aria-labelledby="seo-og-label">
              {uploading ? tx("আপলোড…") : ogImage ? tx("✓ সেট") : tx("+ ছবি")}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && uploadOg(e.target.files[0])}
              />
            </label>
          </div>
          <p className="mt-1 text-xs text-ink-3">
            {tx("Facebook/WhatsApp শেয়ারে এই ছবি দেখায়। ১২০০×৬৩০ আদর্শ।")}
          </p>
        </div>
        <div>
          <label htmlFor="seo-ga-id" className="label">{tx("গুগল অ্যানালিটিক্স আইডি")}</label>
          <input
            id="seo-ga-id"
            className="input"
            placeholder="G-XXXXXXXXXX"
            maxLength={12}
            autoCapitalize="characters"
            value={form.ga_id}
            onChange={(e) => setForm({ ...form, ga_id: e.target.value })}
          />
          <p className="mt-1 text-xs text-ink-3">
            {lang === "en"
              ? "Only a valid GA4 ID is accepted; analytics loads only after browser consent."
              : "শুধু সঠিক GA4 ID গ্রহণ করা হয়; ব্রাউজারে analytics অনুমোদনের পরেই এটি লোড হয়।"}
          </p>
        </div>
        <button disabled={saving} className="btn-primary">
          {saving ? tx("সংরক্ষণ হচ্ছে…") : tx("SEO সংরক্ষণ করুন")}
        </button>
      </form>

      <div className="mt-6 card p-5">
        <h2 className="mb-2 font-semibold text-ink">
          {tx("স্বয়ংক্রিয় SEO (আগে থেকেই সক্রিয়)")}
        </h2>
        <ul className="space-y-1 text-sm text-ink-2">
          <li>
            <span className="text-success" aria-hidden="true">✓</span> robots.txt —{" "}
            <a href="/robots.txt" className="text-brand">
              /robots.txt
            </a>
          </li>
          <li>
            <span className="text-success" aria-hidden="true">✓</span> sitemap.xml —{" "}
            <a href="/sitemap.xml" className="text-brand">
              /sitemap.xml
            </a>
          </li>
          <li><span className="text-success" aria-hidden="true">✓</span> {tx("ক্যানোনিকাল URL")}</li>
          <li><span className="text-success" aria-hidden="true">✓</span> {tx("ওপেন গ্রাফ ও টুইটার কার্ড ট্যাগ")}</li>
          <li><span className="text-success" aria-hidden="true">✓</span> {tx("বাংলা লোকেল (bn_BD)")}</li>
        </ul>
      </div>
    </div>
  );
}
