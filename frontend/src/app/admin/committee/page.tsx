"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Pencil, Trash2, X } from "lucide-react";
import { ListSkeleton } from "@/components/ui/Skeleton";
import { getBrowserClient } from "@/lib/supabase/lazy";
import { roleHas } from "@/lib/roles";
import { useTr } from "@/lib/useLang";

import { useToast } from "@/components/Toast";
import { dbErrorMessage } from "@/lib/dbError";
import AdminGate from "@/components/admin/AdminGate";
import { Card, CardBody } from "@/components/ui/Card";
import { SmartImage } from "@/components/ui/SmartImage";
import { FormField } from "@/components/ui/FormField";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import {
  TIERS,
  isActive,
  socialLinksFor,
  tierLabel,
  tierOf,
  type CommitteeMember,
  type Tier,
} from "@/lib/committee";

/** কার্ডে কোন তথ্য বাকি — ছবি, পরিচিতি (বাংলা বা ইংরেজি), অন্তত একটি সোশ্যাল লিংক। */
function missingInfo(member: CommitteeMember): string[] {
  const missing: string[] = [];
  if (!member.photo_url) missing.push("ছবি নেই");
  if (!(member.bio ?? "").trim() && !(member.bio_en ?? "").trim()) {
    missing.push("পরিচিতি নেই");
  }
  if (socialLinksFor(member).length === 0) missing.push("সোশ্যাল লিংক নেই");
  return missing;
}

type Form = {
  name: string;
  role: string;
  tier: Tier;
  term: string;
  bio: string;
  bio_en: string;
  facebook: string;
  instagram: string;
  youtube: string;
  tiktok: string;
  github: string;
  email: string;
  order: number;
  is_active: boolean;
};

const EMPTY: Form = {
  name: "",
  role: "",
  tier: "executive",
  term: "",
  bio: "",
  bio_en: "",
  facebook: "",
  instagram: "",
  youtube: "",
  tiktok: "",
  github: "",
  email: "",
  order: 0,
  is_active: true,
};

/** tier → পুরোনো `category` (পুরোনো কোড/পেজ এখনো category পড়ে)। */
const categoryFor = (tier: Tier): "founder" | "advisor" | "member" =>
  tier === "founder" ? "founder" : tier === "advisor" ? "advisor" : "member";

const isMissingColumn = (error: unknown): boolean => {
  const e = error as { message?: string; code?: string } | null;
  const message = e?.message ?? "";
  return (
    e?.code === "PGRST204" ||
    e?.code === "42703" ||
    /column .* does not exist/i.test(message) ||
    /Could not find the '.*' column/i.test(message)
  );
};

export default function AdminCommitteePage() {
  const { t: tx, lang } = useTr();
  const toast = useToast();
  const confirm = useConfirm();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [items, setItems] = useState<CommitteeMember[]>([]);
  const [form, setForm] = useState<Form>(EMPTY);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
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
      .from("committee_members")
      .select("*")
      .order("order", { ascending: true });
    setItems((data ?? []) as CommitteeMember[]);
    setReady(true);
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  const set = <K extends keyof Form>(key: K, value: Form[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const resetForm = () => {
    setForm(EMPTY);
    setPhotoUrl(null);
    setEditingId(null);
  };

  const startEdit = (member: CommitteeMember) => {
    setEditingId(member.id);
    setForm({
      name: member.name ?? "",
      role: member.role ?? "",
      tier: tierOf(member),
      term: member.term ?? "",
      bio: member.bio ?? "",
      bio_en: member.bio_en ?? "",
      facebook: member.socials?.facebook ?? "",
      instagram: member.socials?.instagram ?? "",
      youtube: member.socials?.youtube ?? "",
      tiktok: member.socials?.tiktok ?? "",
      github: member.socials?.github ?? "",
      email: member.socials?.email ?? "",
      order: member.order ?? 0,
      is_active: isActive(member),
    });
    setPhotoUrl(member.photo_url ?? null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  async function uploadPhoto(file: File) {
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.url) setPhotoUrl(json.url);
    else toast("error", tx("ছবি আপলোড হয়নি।"));
    setUploading(false);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.role.trim()) {
      toast("error", tx("নাম ও পদবি দুটোই দরকার।"));
      return;
    }
    setSaving(true);
    const supabase = await getBrowserClient();
    const socials: Record<string, string> = {};
    if (form.facebook.trim()) socials.facebook = form.facebook.trim();
    if (form.instagram.trim()) socials.instagram = form.instagram.trim();
    if (form.youtube.trim()) socials.youtube = form.youtube.trim();
    if (form.tiktok.trim()) socials.tiktok = form.tiktok.trim();
    if (form.github.trim()) socials.github = form.github.trim();
    if (form.email.trim()) socials.email = form.email.trim();

    const full = {
      name: form.name.trim(),
      role: form.role.trim(),
      tier: form.tier,
      category: categoryFor(form.tier),
      term: form.term.trim() || null,
      bio: form.bio.trim() || null,
      bio_en: form.bio_en.trim() || null,
      socials,
      order: Number(form.order) || 0,
      is_active: form.is_active,
      photo_url: photoUrl,
    };
    // মাইগ্রেশনের আগে নতুন কলাম নেই — তখন পুরোনো কলামেই লেখা হবে।
    const legacy = {
      name: full.name,
      role: full.role,
      category: full.category,
      order: full.order,
      photo_url: full.photo_url,
    };

    let error: unknown = null;
    if (editingId) {
      const res = await supabase.from("committee_members").update(full).eq("id", editingId);
      error = res.error;
      if (error && isMissingColumn(error)) {
        const retry = await supabase
          .from("committee_members")
          .update(legacy)
          .eq("id", editingId);
        error = retry.error;
      }
    } else {
      const res = await supabase.from("committee_members").insert(full);
      error = res.error;
      if (error && isMissingColumn(error)) {
        const retry = await supabase.from("committee_members").insert(legacy);
        error = retry.error;
      }
    }

    setSaving(false);
    if (error) {
      toast("error", dbErrorMessage(error as never, lang));
      return;
    }
    toast("success", editingId ? tx("হালনাগাদ হয়েছে ✓") : tx("যোগ হয়েছে ✓"));
    resetForm();
    load();
  }

  async function remove(id: string) {
    const ok = await confirm({
      title: tx("সদস্যটি মুছবেন?"),
      description: tx("এটি আর ফেরত আনা যাবে না।"),
      confirmLabel: tx("মুছে ফেলুন"),
      cancelLabel: tx("বাতিল"),
      tone: "danger",
    });
    if (!ok) return;
    const supabase = await getBrowserClient();
    const { error } = await supabase.from("committee_members").delete().eq("id", id);
    if (error) {
      toast("error", dbErrorMessage(error as never, lang));
      return;
    }
    if (editingId === id) resetForm();
    load();
  }

  const groups = useMemo(() => {
    const map = new Map<Tier, CommitteeMember[]>();
    for (const member of items) {
      const tier = tierOf(member);
      const bucket = map.get(tier);
      if (bucket) bucket.push(member);
      else map.set(tier, [member]);
    }
    return TIERS.flatMap((tier) => {
      const people = map.get(tier);
      if (!people || people.length === 0) return [];
      return [
        {
          tier,
          people: [...people].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
        },
      ];
    });
  }, [items]);

  if (!ready) return <ListSkeleton />;
  if (!authed) return <AdminGate />;

  return (
    <div className="space-y-5 pb-10">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
          {tx("কমিটি ব্যবস্থাপনা")}
        </h1>
        <p className="text-xs text-ink-3">
          {tx("নাম, পদবি, স্তর, ছবি ও পরিচিতি — সব এখান থেকেই বদলানো যায়।")}
        </p>
      </header>

      <Card className="mb-6">
        <CardBody className="p-5">
          <form onSubmit={submit}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold text-ink">
                {editingId ? tx("সদস্য সম্পাদনা") : tx("নতুন সদস্য যোগ করুন")}
              </h2>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="btn-ghost btn-sm inline-flex items-center gap-1 text-xs"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  {tx("বাতিল")}
                </button>
              )}
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <FormField label={tx("নাম")} htmlFor="cm-name" required>
                <input
                  id="cm-name"
                  className="input"
                  required
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                />
              </FormField>
              <FormField label={tx("পদবি")} htmlFor="cm-role" required>
                <input
                  id="cm-role"
                  className="input"
                  placeholder={tx("পদবি (যেমন: সভাপতি)")}
                  required
                  value={form.role}
                  onChange={(e) => set("role", e.target.value)}
                />
              </FormField>
              <FormField label={tx("স্তর")} htmlFor="cm-tier">
                <select
                  id="cm-tier"
                  className="input"
                  value={form.tier}
                  onChange={(e) => set("tier", e.target.value as Tier)}
                >
                  {TIERS.map((tier) => (
                    <option key={tier} value={tier}>
                      {tierLabel(tier, lang)}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField label={tx("মেয়াদ")} htmlFor="cm-term">
                <input
                  id="cm-term"
                  className="input"
                  placeholder="২০২৬–২০২৭"
                  value={form.term}
                  onChange={(e) => set("term", e.target.value)}
                />
              </FormField>
              <FormField label={tx("ক্রম (কম = আগে)")} htmlFor="cm-order">
                <input
                  id="cm-order"
                  type="number"
                  className="input"
                  value={form.order}
                  onChange={(e) => set("order", Number(e.target.value))}
                />
              </FormField>
              <div className="flex items-end pb-2">
                <label className="inline-flex items-center gap-2 text-sm font-medium text-ink-2">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) => set("is_active", e.target.checked)}
                    className="h-4 w-4"
                  />
                  {tx("পাবলিক পেজে দেখান")}
                </label>
              </div>
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <FormField label={tx("পরিচিতি (বাংলা)")} htmlFor="cm-bio">
                <textarea
                  id="cm-bio"
                  className="input min-h-[5rem]"
                  placeholder={tx("দুই-তিন বাক্যে পরিচিতি")}
                  value={form.bio}
                  onChange={(e) => set("bio", e.target.value)}
                />
              </FormField>
              <FormField label={tx("পরিচিতি (English)")} htmlFor="cm-bio-en">
                <textarea
                  id="cm-bio-en"
                  className="input min-h-[5rem]"
                  placeholder={tx("দুই-তিন বাক্যে পরিচিতি (ইংরেজি)")}
                  value={form.bio_en}
                  onChange={(e) => set("bio_en", e.target.value)}
                />
              </FormField>
              <FormField label={tx("ফেসবুক লিংক")} htmlFor="cm-fb">
                <input
                  id="cm-fb"
                  className="input"
                  placeholder="https://facebook.com/…"
                  value={form.facebook}
                  onChange={(e) => set("facebook", e.target.value)}
                />
              </FormField>
              <FormField label={tx("ইনস্টাগ্রাম লিংক")} htmlFor="cm-ig">
                <input
                  id="cm-ig"
                  className="input"
                  placeholder="https://instagram.com/…  (বা @handle)"
                  value={form.instagram}
                  onChange={(e) => set("instagram", e.target.value)}
                />
              </FormField>
              <FormField label={tx("ইউটিউব লিংক")} htmlFor="cm-yt">
                <input
                  id="cm-yt"
                  className="input"
                  placeholder="https://youtube.com/@…  (বা @handle)"
                  value={form.youtube}
                  onChange={(e) => set("youtube", e.target.value)}
                />
              </FormField>
              <FormField label={tx("টিকটক লিংক")} htmlFor="cm-tt">
                <input
                  id="cm-tt"
                  className="input"
                  placeholder="https://tiktok.com/@…  (বা @handle)"
                  value={form.tiktok}
                  onChange={(e) => set("tiktok", e.target.value)}
                />
              </FormField>
              <FormField label={tx("গিটহাব লিংক")} htmlFor="cm-gh">
                <input
                  id="cm-gh"
                  className="input"
                  placeholder="https://github.com/…  (বা username)"
                  value={form.github}
                  onChange={(e) => set("github", e.target.value)}
                />
              </FormField>
              <FormField label={tx("ইমেইল")} htmlFor="cm-email">
                <input
                  id="cm-email"
                  type="email"
                  className="input"
                  placeholder="name@example.com"
                  value={form.email}
                  onChange={(e) => set("email", e.target.value)}
                />
              </FormField>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              {photoUrl && (
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full">
                  <SmartImage src={photoUrl} alt="preview" sizes="48px" className="object-cover" />
                </div>
              )}
              <label className="btn-outline cursor-pointer inline-flex items-center gap-1.5">
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
                {uploading ? tx("আপলোড…") : photoUrl ? tx("ছবি বদলান") : tx("ছবি যোগ করুন")}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && uploadPhoto(e.target.files[0])}
                />
              </label>
              {photoUrl && (
                <button
                  type="button"
                  onClick={() => setPhotoUrl(null)}
                  className="btn-ghost btn-sm text-xs text-blood"
                >
                  {tx("ছবি সরান")}
                </button>
              )}
              <button className="btn-primary" disabled={saving}>
                {saving ? tx("সংরক্ষণ…") : editingId ? tx("হালনাগাদ করুন") : tx("যোগ করুন")}
              </button>
            </div>
          </form>
        </CardBody>
      </Card>

      {groups.map((group) => (
        <div key={group.tier} className="mb-6">
          <h3 className="mb-3 flex items-center gap-2 font-bold text-ink">
            {tierLabel(group.tier, lang)}
            <span className="rounded-full bg-surface-2 px-2 py-0.5 text-xs font-semibold text-ink-3">
              {group.people.length}
            </span>
          </h3>
          {/* নাম কখনো কাটা যায় না (`truncate` তুলে দেওয়া হয়েছে): কে কোন
              কার্ড, সেটা আন্দাজে বুঝতে হলে ভুল ব্যক্তিকে সম্পাদনা/মোছার ঝুঁকি
              থাকে। তাই নাম-পদবি পুরো দেখানো হয়, আর কাজের বাটনগুলো আলাদা
              সারিতে ডানে — কার্ডের উচ্চতাও সব সমান থাকে। */}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {group.people.map((member) => (
              <Card key={member.id} className="p-4">
                <CardBody className="flex h-full flex-col gap-3 !p-0">
                  <div className="flex items-start gap-3">
                    {member.photo_url ? (
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full">
                        <SmartImage
                          src={member.photo_url}
                          alt={member.name}
                          sizes="48px"
                          className="object-cover"
                        />
                      </div>
                    ) : (
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-tint font-bold text-brand">
                        {(member.name ?? "?").charAt(0)}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold leading-snug text-ink">{member.name}</p>
                      <p className="mt-0.5 text-xs leading-snug text-brand-text">{member.role}</p>
                      {/* মেয়াদ/সাল — পাবলিক কার্ডেও দেখায়, তাই অ্যাডমিনেও এক নজরে দেখা দরকার */}
                      <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-ink-3">
                        <span className="rounded-full bg-surface-2 px-2 py-0.5 text-ink-2">
                          {tierLabel(tierOf(member), lang)}
                        </span>
                        {member.term ? (
                          <span>
                            {tx("মেয়াদ")}: {member.term}
                          </span>
                        ) : (
                          <span className="text-ink-3">{tx("মেয়াদ নেই")}</span>
                        )}
                      </p>
                    </div>
                  </div>
                  {/* অসম্পূর্ণ তথ্য — শুধু অ্যাডমিনকে দেখায়, পাবলিক কার্ডে নয়।
                      কোন কার্ডে কী বাকি, এক নজরে বোঝার জন্য। */}
                  {missingInfo(member).length > 0 && (
                    <ul className="flex flex-wrap gap-1.5" aria-label={tx("অসম্পূর্ণ তথ্য")}>
                      {missingInfo(member).map((label) => (
                        <li
                          key={label}
                          className="rounded-full border border-blood/25 bg-blood/5 px-2 py-0.5 text-[11px] font-semibold text-blood"
                        >
                          {tx(label)}
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-2">
                    <span className="text-[11px] font-semibold text-ink-3">
                      {tx("ক্রম")} {member.order ?? 0}
                      {isActive(member) ? null : ` · ${tx("লুকানো (পাবলিকে দেখাবে না)")}`}
                    </span>
                    <span className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(member)}
                        aria-label={`${tx("সম্পাদনা")} — ${member.name}`}
                        className="btn-ghost btn-sm"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(member.id)}
                        aria-label={`${tx("মুছে ফেলুন")} — ${member.name}`}
                        className="btn-ghost btn-sm text-blood"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </span>
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
        </div>
      ))}
      {items.length === 0 && (
        <p className="text-center text-sm text-ink-3">{tx("কোনো সদস্য যোগ করা হয়নি।")}</p>
      )}
    </div>
  );
}
