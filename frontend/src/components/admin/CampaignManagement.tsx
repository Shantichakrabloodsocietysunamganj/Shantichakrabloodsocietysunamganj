"use client";

// =============================================================
//  ক্যাম্পেইন ব্যবস্থাপনা — `/admin/campaigns`
//
//  প্রতিষ্ঠাতার নির্দেশ: "নির্দিষ্ট ক্ষমতাপ্রাপ্তরা প্যানেল থেকে ক্যাম্পেইন
//  কখন হবে সেটা ঠিক করতে পারবেন — শুরু ও শেষের সময়।"
//
//  এখানে সময় দিলেই সাইট নিজেই বুঝে নেয় কখন "ক্যাম্পেইন চলছে" দেখাতে হবে।
//  আলাদা করে "চালু/বন্ধ" করতে হয় না।
// =============================================================

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Clock, MapPin, Pencil, Plus, Trash2, X } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/lazy";

import { useConfirm } from "@/components/ui/ConfirmDialog";
import { Card } from "@/components/ui/Card";
import { useTr } from "@/lib/useLang";
import { useToast } from "@/components/Toast";
import { dbErrorMessage } from "@/lib/dbError";
import { shortDate } from "@/lib/format";
import AdminGate from "@/components/admin/AdminGate";
import CampaignParticipantsPanel from "@/components/community/CampaignParticipantsPanel";
import {
  CAMPAIGN_KIND_BN,
  stateOf,
  timeLeftLabel,
  type Campaign,
  type CampaignKind,
} from "@/lib/campaigns";

const KINDS: CampaignKind[] = ["blood_grouping", "donation_drive", "awareness", "other"];

const EMPTY = {
  title: "",
  kind: "donation_drive" as CampaignKind,
  starts_at: "",
  ends_at: "",
  venue: "",
  district: "সুনামগঞ্জ",
  upazila: "",
  details: "",
  is_public: true,
};

type Form = typeof EMPTY;

/** datetime-local মান → ISO (লোকাল সময় ধরে) */
function toIso(local: string): string {
  if (!local) return "";
  const d = new Date(local);
  return Number.isFinite(d.getTime()) ? d.toISOString() : "";
}

/** ISO → datetime-local মান */
function toLocalInput(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function AdminCampaignsPage() {
  const { t: tx, lang } = useTr();
  const confirmAction = useConfirm();
  const toast = useToast();
  const router = useRouter();

  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [items, setItems] = useState<Campaign[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [form, setForm] = useState<Form>(EMPTY);
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => new Date());

  const load = useCallback(async () => {
    const supabase = await getBrowserClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }
    const { data: granted, error: permissionError } = await supabase.rpc("has_permission", {
      p_permission_key: "campaigns.manage", p_org_id: null,
    });
    if (permissionError || granted !== true) {
      setAuthed(false);
      setItems([]);
      setReady(true);
      return;
    }
    setAuthed(true);

    const [{ data }, { data: overview }] = await Promise.all([
      supabase
        .from("campaigns")
        .select("id, title, kind, starts_at, ends_at, venue, district, upazila, details, is_public")
        .is("deleted_at", null)
        .order("starts_at", { ascending: false }),
      supabase.rpc("get_campaign_overview"),
    ]);

    setItems((data as Campaign[]) ?? []);
    const map: Record<string, number> = {};
    for (const r of (overview as { campaign_id: string | null; donor_count: number }[]) ?? []) {
      if (r.campaign_id) map[r.campaign_id] = Number(r.donor_count);
    }
    setCounts(map);
    setReady(true);
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));

  function startEdit(c: Campaign) {
    setEditing(c.id);
    setForm({
      title: c.title,
      kind: c.kind,
      starts_at: toLocalInput(c.starts_at),
      ends_at: toLocalInput(c.ends_at),
      venue: c.venue ?? "",
      district: c.district ?? "",
      upazila: c.upazila ?? "",
      details: c.details ?? "",
      is_public: c.is_public,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function reset() {
    setEditing(null);
    setForm(EMPTY);
  }

  async function submit(e: React.FormEvent) {
    const supabase = await getBrowserClient();
    e.preventDefault();

    const startsAt = toIso(form.starts_at);
    const endsAt = toIso(form.ends_at);

    if (!startsAt || !endsAt) {
      toast("error", tx("শুরুর ও শেষের সময় দুটোই দিন।"));
      return;
    }
    if (new Date(endsAt) <= new Date(startsAt)) {
      toast("error", tx("শেষের সময় শুরুর সময়ের পরে হতে হবে।"));
      return;
    }

    setBusy(true);
    const payload = {
      title: form.title.trim(),
      kind: form.kind,
      starts_at: startsAt,
      ends_at: endsAt,
      venue: form.venue.trim() || null,
      district: form.district.trim() || null,
      upazila: form.upazila.trim() || null,
      details: form.details.trim() || null,
      is_public: form.is_public,
    };

    const { error } = editing
      ? await supabase.from("campaigns").update(payload).eq("id", editing).select("id").single()
      : await supabase.from("campaigns").insert(payload);

    setBusy(false);

    if (error) {
      toast("error", dbErrorMessage(error as never, lang));
      return;
    }
    toast("success", editing ? tx("ক্যাম্পেইন আপডেট হয়েছে।") : tx("ক্যাম্পেইন যোগ হয়েছে।"));
    reset();
    load();
  }

  async function remove(c: Campaign) {
    const supabase = await getBrowserClient();
    if (!await confirmAction({
      title: tx("এই ক্যাম্পেইনটি সরিয়ে ফেলবেন? তালিকা ও অনুরোধ অটুট থাকবে।"),
      tone: "danger", confirmLabel: lang === "en" ? "Remove" : "সরান",
    })) return;
    const { error } = await supabase
      .from("campaigns")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", c.id).select("id").single();
    if (error) {
      toast("error", dbErrorMessage(error as never, lang));
      return;
    }
    toast("success", tx("ক্যাম্পেইন সরানো হয়েছে।"));
    if (editing === c.id) reset();
    load();
  }

  if (!ready) return <div className="py-16 text-center text-ink-3">{tx("লোড হচ্ছে…")}</div>;
  if (!authed) return <AdminGate />;

  const live = items.filter((c) => stateOf(c, now) === "running");

  return (
    <div className="space-y-5">
      <header className="mb-4">
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
          {tx("ক্যাম্পেইন")}
        </h1>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-ink-2">
          {tx("শুরু ও শেষের সময় দিন — সময় হলে সাইটে নিজেই “ক্যাম্পেইন চলছে” দেখাবে, শেষ হলে মিলিয়ে যাবে।")}
        </p>
      </header>

      {live.length > 0 && (
        <p className="rounded-xl border border-blood/30 bg-blood-50 px-4 py-3 text-sm text-blood dark:border-blood-500/30 dark:bg-blood-950 dark:text-blood-300">
          {tx("এখন চলছে")}: {live.map((c) => c.title).join(" · ")}
        </p>
      )}

      <Card as="form" onSubmit={submit} className="p-5">
        <h2 className="mb-3 font-semibold text-ink">
          {editing ? tx("ক্যাম্পেইন সম্পাদনা") : tx("নতুন ক্যাম্পেইন")}
        </h2>

        <div className="grid gap-3 sm:grid-cols-2">
          <input
            className="input"
            placeholder={tx("ক্যাম্পেইনের নাম *")}
            required
            minLength={3}
            maxLength={120}
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
          />
          <select
            className="input"
            value={form.kind}
            onChange={(e) => set("kind", e.target.value as CampaignKind)}
            aria-label={tx("ধরন")}
          >
            {KINDS.map((k) => (
              <option key={k} value={k}>
                {tx(CAMPAIGN_KIND_BN[k])}
              </option>
            ))}
          </select>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-ink-2">{tx("শুরু *")}</span>
            <input
              type="datetime-local"
              className="input"
              required
              value={form.starts_at}
              onChange={(e) => set("starts_at", e.target.value)}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-ink-2">{tx("শেষ *")}</span>
            <input
              type="datetime-local"
              className="input"
              required
              value={form.ends_at}
              onChange={(e) => set("ends_at", e.target.value)}
            />
          </label>

          <input
            className="input"
            placeholder={tx("স্থান / ভেন্যু")}
            value={form.venue}
            onChange={(e) => set("venue", e.target.value)}
          />
          <input
            className="input"
            placeholder={tx("উপজেলা")}
            value={form.upazila}
            onChange={(e) => set("upazila", e.target.value)}
          />
          <input
            className="input"
            placeholder={tx("জেলা")}
            value={form.district}
            onChange={(e) => set("district", e.target.value)}
          />
        </div>

        <textarea
          className="input mt-3"
          placeholder={tx("বিস্তারিত (ঐচ্ছিক)")}
          maxLength={1000}
          rows={2}
          value={form.details}
          onChange={(e) => set("details", e.target.value)}
        />

        <label className="mt-3 flex items-center gap-2 text-sm text-ink-2">
          <input
            type="checkbox"
            checked={form.is_public}
            onChange={(e) => set("is_public", e.target.checked)}
          />
          {tx("ওয়েবসাইটে দেখান")}
        </label>

        <div className="mt-3 flex flex-wrap gap-2">
          <button className="btn-primary" disabled={busy}>
            {editing ? tx("আপডেট করুন") : tx("যোগ করুন")}
          </button>
          {editing && (
            <button type="button" onClick={reset} className="btn-ghost">
              <X className="mr-1 inline h-4 w-4" aria-hidden="true" />
              {tx("বাতিল")}
            </button>
          )}
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((c) => {
          const state = stateOf(c, now);
          return (
            <Card key={c.id} className="flex flex-col p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span
                    className={
                      state === "running"
                        ? "text-xs font-bold text-blood"
                        : state === "upcoming"
                          ? "text-xs font-bold text-accent-700"
                          : "text-xs font-bold text-ink-3"
                    }
                  >
                    {state === "running"
                      ? tx("চলছে")
                      : state === "upcoming"
                        ? tx("আসছে")
                        : tx("শেষ")}
                    {state !== "ended" && ` · ${timeLeftLabel(state === "running" ? c.ends_at : c.starts_at, now, lang)}`}
                  </span>
                  <h2 className="mt-1 font-semibold text-ink">{c.title}</h2>
                  <p className="text-xs text-ink-2">{tx(CAMPAIGN_KIND_BN[c.kind])}</p>
                </div>
                {!c.is_public && (
                  <span className="rounded bg-surface-2 px-1.5 py-0.5 text-[10px] font-bold text-ink-2">
                    {tx("অপ্রকাশিত")}
                  </span>
                )}
              </div>

              <dl className="mt-3 space-y-1 text-xs text-ink-2">
                <div className="flex items-center gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {shortDate(c.starts_at, lang)} — {shortDate(c.ends_at, lang)}
                </div>
                {(c.venue || c.upazila) && (
                  <div className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {[c.venue, c.upazila].filter(Boolean).join(", ")}
                  </div>
                )}
                <div className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {tx("তালিকায় নাম")}: {counts[c.id] ?? 0}
                </div>
              </dl>

              <div className="mt-3">
                <CampaignParticipantsPanel campaignId={c.id} />
              </div>

              <div className="mt-3 flex gap-1 border-t border-line pt-3">
                <button
                  type="button"
                  onClick={() => startEdit(c)}
                  className="btn-ghost btn-sm text-xs"
                >
                  <Pencil className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
                  {tx("সম্পাদনা")}
                </button>
                <button
                  type="button"
                  onClick={() => remove(c)}
                  className="btn-ghost btn-sm ml-auto text-xs text-blood"
                >
                  <Trash2 className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
                  {tx("সরান")}
                </button>
              </div>
            </Card>
          );
        })}
        {items.length === 0 && (
          <p className="col-span-full flex items-center justify-center gap-2 rounded-xl border border-dashed border-line py-10 text-sm text-ink-3">
            <Plus className="h-4 w-4" aria-hidden="true" />
            {tx("এখনো কোনো ক্যাম্পেইন নেই — উপরের ফর্ম দিয়ে প্রথমটি যোগ করুন।")}
          </p>
        )}
      </div>
    </div>
  );
}
