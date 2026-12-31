"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { ListSkeleton } from "@/components/ui/Skeleton";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { roleHas } from "@/lib/roles";
import { useTr } from "@/lib/useLang";
import { dbErrorMessage } from "@/lib/dbError";
import { normalizeGa4MeasurementId } from "@/lib/analytics-consent";
import AdminGate from "@/components/admin/AdminGate";
import { Card, CardBody } from "@/components/ui/Card";
import { FormField } from "@/components/ui/FormField";
import { StatusLine } from "@/components/ui/StatusLine";
import { Callout } from "@/components/ui/Callout";
import { SmartImage } from "@/components/ui/SmartImage";
import { Search } from "lucide-react";

export default function AdminSeoPage() {
  const { t: tx, lang } = useTr();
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
  }, [getClient, router]);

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
    const supabase = await getClient();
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

  if (!ready) return <ListSkeleton />;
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
        <Callout tone="success">{tx("✓ সংরক্ষিত হয়েছে")}</Callout>
      )}

      {saveError && (
        <Callout tone="blood">{saveError}</Callout>
      )}

      <Card>
      <CardBody className="p-6 space-y-4">
      <form onSubmit={save}>
        <FormField label={tx("মেটা টাইটেল")} htmlFor="seo-meta-title" hint={tx("খালি রাখলে ডিফল্ট ব্যবহার হবে। ৫০-৬০ অক্ষর আদর্শ।")}>
          <input
            id="seo-meta-title"
            className="input"
            placeholder="Shantichakra Blood Society | Donate Blood, Save Lives"
            value={form.meta_title}
            onChange={(e) => setForm({ ...form, meta_title: e.target.value })}
          />
        </FormField>
        <FormField label={tx("মেটা বর্ণনা")} htmlFor="seo-meta-description" hint={tx("১৫০-১৬০ অক্ষর আদর্শ। Google সার্চে দেখায়।")}>
          <textarea
            id="seo-meta-description"
            className="input min-h-20"
            placeholder={tx("স্বেচ্ছাসেবী রক্তদান নেটওয়ার্ক — সিলেট বিভাগ...")}
            value={form.meta_description}
            onChange={(e) => setForm({ ...form, meta_description: e.target.value })}
          />
        </FormField>
        <FormField label={tx("মেটা কীওয়ার্ড (কমা দিয়ে আলাদা)")} htmlFor="seo-meta-keywords">
          <input
            id="seo-meta-keywords"
            className="input"
            placeholder={tx("রক্তদান, blood donation, Sylhet, Sunamganj")}
            value={form.meta_keywords}
            onChange={(e) => setForm({ ...form, meta_keywords: e.target.value })}
          />
        </FormField>
        <FormField label="Open Graph Image (Social Share)" htmlFor="seo-og" hint={tx("Facebook/WhatsApp শেয়ারে এই ছবি দেখায়। ১২০০×৬৩০ আদর্শ।")}>
          <div className="flex items-center gap-4">
            {ogImage && (
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg">
                <SmartImage src={ogImage} alt="OG" sizes="64px" className="object-cover" />
              </div>
            )}
            <label className="btn-outline cursor-pointer" aria-labelledby="seo-og-label">
              {uploading ? tx("আপলোড…") : ogImage ? tx("✓ সেট") : tx("+ ছবি")}
              <input
                id="seo-og"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && uploadOg(e.target.files[0])}
              />
            </label>
          </div>
        </FormField>
        <FormField label={tx("গুগল অ্যানালিটিক্স আইডি")} htmlFor="seo-ga-id" hint={lang === "en" ? "Only a valid GA4 ID is accepted; analytics loads only after browser consent." : "শুধু সঠিক GA4 ID গ্রহণ করা হয়; ব্রাউজারে analytics অনুমোদনের পরেই এটি লোড হয়।"}>
          <input
            id="seo-ga-id"
            className="input"
            placeholder="G-XXXXXXXXXX"
            maxLength={12}
            autoCapitalize="characters"
            value={form.ga_id}
            onChange={(e) => setForm({ ...form, ga_id: e.target.value })}
          />
        </FormField>
        <button disabled={saving} className="btn-primary">
          {saving ? tx("সংরক্ষণ হচ্ছে…") : tx("SEO সংরক্ষণ করুন")}
        </button>
      </form>
      </CardBody>
      </Card>

      {/* GA4 সেটআপের সহায়িকা — আইডি কোথা থেকে আসে আর সেট করার পর কী হয় */}
      <div className="mt-6 card p-5">
        <h2 className="mb-2 font-semibold text-ink">
          {tx("Google Analytics 4 — কীভাবে চালু করবেন")}
        </h2>
        {normalizeGa4MeasurementId(form.ga_id) ? (
          <StatusLine kind="ok">
            {lang === "en"
              ? `Measurement ID ${normalizeGa4MeasurementId(form.ga_id)} is saved. Data starts arriving in GA4 → Reports → Realtime after a visitor accepts analytics cookies.`
              : `মেজারমেন্ট আইডি ${normalizeGa4MeasurementId(form.ga_id)} সংরক্ষিত আছে। দর্শনার্থী analytics কুকি অনুমোদন করার পর GA4 → রিপোর্ট → রিয়েলটাইম-এ ডেটা দেখা যাবে।`}
          </StatusLine>
        ) : (
          <StatusLine kind="info">
            {lang === "en"
              ? "No ID yet — nothing is loaded and no data is collected. The site works exactly the same without it."
              : "এখনো আইডি নেই — কিছুই লোড হয় না, কোনো ডেটাও জমা হয় না। আইডি না দিলেও সাইট একদম একইভাবে চলে।"}
          </StatusLine>
        )}
        <ol className="mt-3 space-y-1.5 text-sm text-ink-2">
          <li>
            {lang === "en" ? "1. Open " : "১. "}
            <a
              href="https://analytics.google.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-brand underline"
            >
              analytics.google.com
            </a>{" "}
            {lang === "en"
              ? "→ Admin → Create property → add a Web data stream for this site."
              : "→ Admin → Create property → এই সাইটের জন্য একটি Web data stream যোগ করুন।"}
          </li>
          <li>
            {lang === "en"
              ? "2. Copy the Measurement ID (looks like G-AB12CD34EF) and paste it in the field above, then save."
              : "২. Measurement ID কপি করুন (দেখতে G-AB12CD34EF-এর মতো) এবং উপরের ঘরে বসিয়ে সংরক্ষণ করুন।"}
          </li>
          <li>
            {lang === "en"
              ? "3. Open the site in a browser, accept analytics cookies, then check Realtime in GA4."
              : "৩. ব্রাউজারে সাইট খুলে analytics কুকি অনুমোদন করুন, তারপর GA4-এর Realtime দেখুন।"}
          </li>
          <li>
            {lang === "en"
              ? "Privacy: without consent only an anonymous page view is recorded and nothing is sent to Google."
              : "গোপনীয়তা: অনুমোদন ছাড়া শুধু একটি বেনামি পেজ-ভিউ গণনা হয়, Google-এ কিছুই পাঠানো হয় না।"}
          </li>
        </ol>
      </div>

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
