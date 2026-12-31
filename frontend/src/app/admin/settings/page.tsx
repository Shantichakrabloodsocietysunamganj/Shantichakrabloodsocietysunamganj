"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { ListSkeleton } from "@/components/ui/Skeleton";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { roleHas } from "@/lib/roles";
import { useTr } from "@/lib/useLang";
import { dbErrorMessage } from "@/lib/dbError";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { Card, CardBody } from "@/components/ui/Card";
import { FormField } from "@/components/ui/FormField";
import { Callout } from "@/components/ui/Callout";
import { StatusLine } from "@/components/ui/StatusLine";
import { SmartImage } from "@/components/ui/SmartImage";
import AdminGate from "@/components/admin/AdminGate";
import {
  EMERGENCY_STALE_DAYS,
  isValidVerifiedDate,
  verifiedDaysAgo,
} from "@/lib/emergencyVerified";
import { shortDate } from "@/lib/format";
import { Image as ImageIcon } from "lucide-react";

export default function AdminSettingsPage() {
  const { t: tx, lang } = useTr();
  const confirmDialog = useConfirm();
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

  // /emergency তালিকার "সর্বশেষ যাচাই" — খালি রাখলে তারিখ দেখানো হয় না,
  // বানানো তারিখ কখনো নয়।
  const [emergencyOn, setEmergencyOn] = useState("");
  const [emergencyBy, setEmergencyBy] = useState("");
  const [savingEmergency, setSavingEmergency] = useState(false);
  const [emergencyMsg, setEmergencyMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(
    null,
  );

  const [gallery, setGallery] = useState<any[]>([]);
  const [uploadingImg, setUploadingImg] = useState(false);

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
      setEmergencyOn(s.data.emergency_verified_on ?? "");
      setEmergencyBy(s.data.emergency_verified_by ?? "");
    }
    setGallery(g.data ?? []);
    setReady(true);
  }, [getClient, router]);

  useEffect(() => {
    load();
  }, [load]);

  async function uploadLogo(file: File) {
    setUploadingLogo(true);
    try {
      const supabase = await getClient();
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
    const supabase = await getClient();
    const { error } = await supabase.from("site_settings").update(form).eq("id", 1);
    setSaving(false);
    if (error) {
      setSaveError(dbErrorMessage(error, lang));
      return;
    }
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 2500);
  }

  async function saveEmergencyVerify(e: React.FormEvent) {
    e.preventDefault();
    setEmergencyMsg(null);
    if (!isValidVerifiedDate(emergencyOn)) {
      setEmergencyMsg({ kind: "error", text: tx("তারিখ ভবিষ্যতের হতে পারবে না।") });
      return;
    }
    setSavingEmergency(true);
    const supabase = await getClient();
    const { error } = await supabase
      .from("site_settings")
      .update({
        emergency_verified_on: emergencyOn || null,
        emergency_verified_by: emergencyBy.trim() || null,
      })
      .eq("id", 1);
    setSavingEmergency(false);
    if (error) {
      setEmergencyMsg({ kind: "error", text: dbErrorMessage(error, lang) });
      return;
    }
    setEmergencyBy(emergencyBy.trim());
    setEmergencyMsg({ kind: "ok", text: tx("✓ যাচাইয়ের তথ্য সংরক্ষিত হয়েছে") });
    setTimeout(() => setEmergencyMsg(null), 3000);
  }

  async function uploadGallery(files: FileList) {
    setUploadingImg(true);
    const supabase = await getClient();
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
    const supabase = await getClient();
    await supabase.from("gallery").delete().eq("id", id);
    load();
  }

  if (!ready) return <ListSkeleton />;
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
        <Callout tone="blood">{saveError}</Callout>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Logo */}
        <Card>
        <CardBody className="p-6">
          <h2 className="font-semibold text-ink">{tx("লোগো")}</h2>
          <p className="mt-1 text-sm text-ink-2">{tx("সাইটের সব জায়গায় দেখাবে।")}</p>
          <div className="mt-4 flex items-center gap-4">
            <div className="relative flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl bg-surface-2 ring-1 ring-line">
              {logoUrl ? (
                <SmartImage src={logoUrl} alt="logo" sizes="32px" className="h-full w-full object-contain p-1" />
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
        </CardBody>
        </Card>

        {/* Contact info */}
        <Card>
        <CardBody className="p-6">
          <h2 className="font-semibold text-ink">{tx("যোগাযোগের তথ্য")}</h2>
          <p className="mt-1 text-sm text-ink-2">{tx("Footer-এ দেখাবে।")}</p>
          <form onSubmit={saveInfo} className="mt-4 space-y-3">
            <FormField label={tx("ফোন")} htmlFor="s-phone">
              <input
                id="s-phone"
                className="input"
                placeholder={tx("ফোন")}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </FormField>
            <FormField label={tx("ইমেইল")} htmlFor="s-email">
              <input
                id="s-email"
                className="input"
                placeholder={tx("ইমেইল")}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </FormField>
            <FormField label={tx("ঠিকানা")} htmlFor="s-address">
              <input
                id="s-address"
                className="input"
                placeholder={tx("ঠিকানা")}
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </FormField>
            <FormField label={tx("Facebook লিংক")} htmlFor="s-fb">
              <input
                id="s-fb"
                className="input"
                placeholder={tx("Facebook লিংক")}
                value={form.facebook}
                onChange={(e) => setForm({ ...form, facebook: e.target.value })}
              />
            </FormField>
            <FormField label={tx("WhatsApp লিংক")} htmlFor="s-wa">
              <input
                id="s-wa"
                className="input"
                placeholder={tx("WhatsApp লিংক")}
                value={form.whatsapp}
                onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
              />
            </FormField>
            <button disabled={saving} className="btn-primary w-full">
              {saving ? tx("সংরক্ষণ হচ্ছে…") : tx("সংরক্ষণ করুন")}
            </button>
          </form>
        </CardBody>
        </Card>
      </div>

      {/* Website Content */}
      <Card className="mt-6">
      <CardBody className="p-6">
        <h2 className="font-semibold text-ink">{tx("ওয়েবসাইট কন্টেন্ট")}</h2>
        <p className="mt-1 text-sm text-ink-2">
          {tx("হিরো ব্যাজ, মিশন ও ভিশন টেক্সট পরিবর্তন করুন।")}
        </p>
        <form onSubmit={saveInfo} className="mt-4 space-y-3">
          <FormField label={tx("হিরো ব্যাজ (badge)")} htmlFor="settings-hero-badge">
            <input
              id="settings-hero-badge"
              className="input"
              placeholder={tx("সিলেট বিভাগ জুড়ে...")}
              value={form.hero_badge}
              onChange={(e) => setForm({ ...form, hero_badge: e.target.value })}
            />
          </FormField>
          <FormField label={tx("হিরো বর্ণনা")} htmlFor="settings-hero-desc">
            <textarea
              id="settings-hero-desc"
              className="input min-h-20"
              placeholder={tx("জরুরি মুহূর্তে...")}
              value={form.hero_desc}
              onChange={(e) => setForm({ ...form, hero_desc: e.target.value })}
            />
          </FormField>
          <FormField label={tx("মিশন")} htmlFor="settings-mission">
            <textarea
              id="settings-mission"
              className="input min-h-20"
              value={form.mission}
              onChange={(e) => setForm({ ...form, mission: e.target.value })}
            />
          </FormField>
          <FormField label={tx("ভিশন")} htmlFor="settings-vision">
            <textarea
              id="settings-vision"
              className="input min-h-20"
              value={form.vision}
              onChange={(e) => setForm({ ...form, vision: e.target.value })}
            />
          </FormField>
          <button disabled={saving} className="btn-primary">
            {saving ? tx("সংরক্ষণ হচ্ছে…") : tx("কন্টেন্ট সংরক্ষণ করুন")}
          </button>
        </form>
        </CardBody>
        </Card>

      {/* জরুরি তালিকার যাচাই-তারিখ — /emergency পাতায় প্রকাশ্যে দেখায় */}
      <Card className="mt-6">
      <CardBody className="p-6">
        <h2 className="font-semibold text-ink">{tx("জরুরি নম্বরের সর্বশেষ যাচাই")}</h2>
        <p className="mt-1 text-sm text-ink-2">
          {tx("এই তারিখ ও নাম /emergency পাতায় দেখাবে। ফোন নম্বর বদলাতে পারে, তাই কে কবে যাচাই করেছেন তা জানানো দরকার। খালি রাখলে কোনো তারিখ দেখানো হবে না।")}
        </p>
        <form onSubmit={saveEmergencyVerify} className="mt-4 grid gap-3 sm:grid-cols-2">
          <FormField label={tx("শেষ কবে যাচাই করেছেন")} htmlFor="emergency-on">
            <input
              id="emergency-on"
              type="date"
              className="input"
              value={emergencyOn}
              max={new Date().toISOString().slice(0, 10)}
              onChange={(e) => setEmergencyOn(e.target.value)}
              disabled={savingEmergency}
            />
          </FormField>
          <FormField label={tx("কে যাচাই করেছেন (নাম বা পদ)")} htmlFor="emergency-by">
            <input
              id="emergency-by"
              type="text"
              className="input"
              value={emergencyBy}
              maxLength={60}
              placeholder={tx("যেমন: সাধারণ সম্পাদক")}
              onChange={(e) => setEmergencyBy(e.target.value)}
              disabled={savingEmergency}
            />
          </FormField>
          <div className="sm:col-span-2 space-y-2">
            {emergencyOn && (
              <p className="text-sm text-ink-2">
                {(() => {
                  const days = verifiedDaysAgo(emergencyOn);
                  if (days === null) return null;
                  const label =
                    days === 0
                      ? lang === "en"
                        ? "verified today"
                        : "আজ যাচাই করা হয়েছে"
                      : lang === "en"
                        ? `verified ${days} days ago`
                        : `${days} দিন আগে যাচাই করা হয়েছে`;
                  return (
                    <span className={days > EMERGENCY_STALE_DAYS ? "font-semibold text-blood" : ""}>
                      {shortDate(emergencyOn, lang)} — {label}
                      {days > EMERGENCY_STALE_DAYS
                        ? lang === "en"
                          ? " · verify again"
                          : " · আবার যাচাই করুন"
                        : ""}
                    </span>
                  );
                })()}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" className="btn-primary min-h-[44px]" disabled={savingEmergency}>
                {savingEmergency ? tx("সংরক্ষণ হচ্ছে…") : tx("সংরক্ষণ করুন")}
              </button>
              <button
                type="button"
                className="btn-outline min-h-[44px]"
                disabled={savingEmergency}
                onClick={() => setEmergencyOn(new Date().toISOString().slice(0, 10))}
              >
                {tx("আজকের তারিখ বসান")}
              </button>
              {emergencyOn && (
                <button
                  type="button"
                  className="btn-ghost btn-sm text-blood min-h-[44px]"
                  disabled={savingEmergency}
                  onClick={() => {
                    setEmergencyOn("");
                    setEmergencyMsg(null);
                  }}
                >
                  {tx("তারিখ মুছুন")}
                </button>
              )}
              {emergencyMsg && (
                <StatusLine kind={emergencyMsg.kind}>{emergencyMsg.text}</StatusLine>
              )}
            </div>
          </div>
        </form>
      </CardBody>
      </Card>

      {/* Gallery */}
      <Card className="mt-6">
      <CardBody className="p-6">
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
                <div className="relative aspect-square w-full overflow-hidden">
                  <SmartImage src={img.image_url} alt={img.title ?? ""} sizes="(max-width: 640px) 100vw, 25vw" className="h-full w-full object-cover" />
                </div>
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
        </CardBody>
        </Card>
    </div>
  );
}
