"use client";

// =============================================================
//  দাতা-তালিকা (কাগজের খাতার বদলে) — `/admin/roster`
//
//  প্রতিষ্ঠাতার নির্দেশ: "ক্যাম্পেইনের ভিতরে বা বাইরে নির্দিষ্ট ক্ষমতাপ্রাপ্তরা
//  দাতার নাম ও নম্বর যোগ করবেন; সেগুলো সরাসরি দাতা-তালিকায় যাবে এবং
//  ওয়েবসাইটে সবার জন্য খোঁজা যাবে।"
//
//  এখানে নম্বর পুরোটা দেখা যায় (অনুমতিধারীর কাজ), ওয়েবসাইটে কেবল
//  আধা-ঢাকা নম্বর যায় — সেটা ডেটাবেসের ভিউ নিজেই নিশ্চিত করে।
// =============================================================

import { useCallback, useEffect, useMemo, useState } from "react";
import { ListSkeleton } from "@/components/ui/Skeleton";
import { useRouter } from "next/navigation";
import { Pencil, Phone, Plus, Search, Trash2, Upload, X } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/lazy";
import { canManageRoster } from "@/lib/roles";
import { BLOOD_GROUPS } from "@/data/constants";
import { useTr } from "@/lib/useLang";
import { useToast } from "@/components/Toast";
import { dbErrorMessage } from "@/lib/dbError";
import AdminGate from "@/components/admin/AdminGate";
import { Card, CardBody } from "@/components/ui/Card";
import { FormField } from "@/components/ui/FormField";
import SearchField from "@/components/ui/SearchField";

type RosterRow = {
  id: string;
  campaign_id: string | null;
  full_name: string;
  phone: string;
  blood_group: string | null;
  upazila: string | null;
  note: string | null;
  created_at: string;
};

type CampaignMini = { id: string; title: string; starts_at: string; ends_at: string };

const EMPTY = {
  full_name: "",
  phone: "",
  blood_group: "",
  upazila: "",
  campaign_id: "",
  note: "",
};

type Form = typeof EMPTY;

export default function AdminRosterPage() {
  const { t: tx, lang } = useTr();
  const toast = useToast();
  const router = useRouter();

  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [rows, setRows] = useState<RosterRow[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignMini[]>([]);
  const [form, setForm] = useState<Form>(EMPTY);
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [whichCampaign, setWhichCampaign] = useState("");
  const [bulk, setBulk] = useState("");
  const [showBulk, setShowBulk] = useState(false);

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
    if (!canManageRoster(prof?.role)) {
      setReady(true);
      return;
    }
    setAuthed(true);

    const [{ data: roster }, { data: camps }] = await Promise.all([
      supabase
        .from("campaign_donors")
        .select("id, campaign_id, full_name, phone, blood_group, upazila, note, created_at")
        .is("deleted_at", null)
        .order("created_at", { ascending: false })
        .limit(500),
      supabase
        .from("campaigns")
        .select("id, title, starts_at, ends_at")
        .is("deleted_at", null)
        .order("starts_at", { ascending: false })
        .limit(100),
    ]);

    setRows((roster as RosterRow[]) ?? []);
    setCampaigns((camps as CampaignMini[]) ?? []);
    setReady(true);
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));

  const campaignTitle = useMemo(() => {
    const map = new Map(campaigns.map((c) => [c.id, c.title]));
    return (id: string | null) => (id ? (map.get(id) ?? "—") : "—");
  }, [campaigns]);

  function startEdit(r: RosterRow) {
    setEditing(r.id);
    setForm({
      full_name: r.full_name,
      phone: r.phone,
      blood_group: r.blood_group ?? "",
      upazila: r.upazila ?? "",
      campaign_id: r.campaign_id ?? "",
      note: r.note ?? "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function reset() {
    setEditing(null);
    setForm(EMPTY);
  }

  function badPhone(p: string): boolean {
    const digits = p.replace(/\D/g, "");
    return digits.length < 6 || digits.length > 15;
  }

  async function submit(e: React.FormEvent) {
    const supabase = await getBrowserClient();
    e.preventDefault();
    if (form.full_name.trim().length < 2) {
      toast("error", tx("দাতার নাম লিখুন।"));
      return;
    }
    if (badPhone(form.phone)) {
      toast("error", tx("সঠিক ফোন নম্বর লিখুন।"));
      return;
    }

    setBusy(true);
    const payload = {
      full_name: form.full_name.trim(),
      phone: form.phone.trim(),
      blood_group: form.blood_group || null,
      upazila: form.upazila.trim() || null,
      campaign_id: form.campaign_id || null,
      note: form.note.trim() || null,
    };

    const { error } = editing
      ? await supabase.from("campaign_donors").update(payload).eq("id", editing)
      : await supabase.from("campaign_donors").insert(payload);

    setBusy(false);

    if (error) {
      toast("error", dbErrorMessage(error as never, lang));
      return;
    }
    toast("success", editing ? tx("তালিকা আপডেট হয়েছে।") : tx("দাতা যোগ হয়েছে।"));
    reset();
    load();
  }

  async function remove(r: RosterRow) {
    const supabase = await getBrowserClient();
    if (!window.confirm(tx("এই নামটি তালিকা থেকে সরাবেন?"))) return;
    const { error } = await supabase
      .from("campaign_donors")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", r.id);
    if (error) {
      toast("error", dbErrorMessage(error as never, lang));
      return;
    }
    toast("success", tx("সরানো হয়েছে।"));
    if (editing === r.id) reset();
    load();
  }

  /**
   * খাতার মতো করে একসাথে অনেক নাম — প্রতি লাইনে: নাম, নম্বর, গ্রুপ(ঐচ্ছিক), এলাকা(ঐচ্ছিক)
   */
  async function addBulk() {
    const supabase = await getBrowserClient();
    const lines = bulk
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    const parsed: {
      full_name: string;
      phone: string;
      blood_group: string | null;
      upazila: string | null;
      campaign_id: string | null;
    }[] = [];
    const skipped: number[] = [];

    lines.forEach((line, i) => {
      const parts = line.split(/[,\t;]/).map((p) => p.trim());
      const name = parts[0] ?? "";
      const phone = parts[1] ?? "";
      if (name.length < 2 || badPhone(phone)) {
        skipped.push(i + 1);
        return;
      }
      const group = parts[2] && BLOOD_GROUPS.includes(parts[2] as never) ? parts[2] : null;
      parsed.push({
        full_name: name,
        phone,
        blood_group: group,
        upazila: parts[3] || null,
        campaign_id: form.campaign_id || null,
      });
    });

    if (parsed.length === 0) {
      toast("error", tx("কোনো সঠিক লাইন পাওয়া যায়নি। প্রতিটি লাইনে নাম ও নম্বর দিন।"));
      return;
    }

    setBusy(true);
    const { error } = await supabase.from("campaign_donors").insert(parsed);
    setBusy(false);

    if (error) {
      toast("error", dbErrorMessage(error as never, lang));
      return;
    }
    toast(
      "success",
      skipped.length
        ? tx(`${parsed.length}টি যোগ হয়েছে, ${skipped.length}টি বাদ গেছে (নাম/নম্বর ঠিক নেই)।`)
        : tx(`${parsed.length}টি নাম যোগ হয়েছে।`),
    );
    setBulk("");
    setShowBulk(false);
    load();
  }

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (whichCampaign === "__none__" && r.campaign_id) return false;
      if (whichCampaign && whichCampaign !== "__none__" && r.campaign_id !== whichCampaign) return false;
      if (!needle) return true;
      return (
        r.full_name.toLowerCase().includes(needle) ||
        r.phone.includes(needle) ||
        (r.upazila ?? "").toLowerCase().includes(needle)
      );
    });
  }, [rows, query, whichCampaign]);

  if (!ready) return <ListSkeleton />;
  if (!authed) return <AdminGate />;

  return (
    <div className="space-y-5">
      <header className="mb-4">
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
          {tx("দাতা-তালিকা (খাতার বদলে)")}
        </h1>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-ink-2">
          {tx("খাতার নাম-নম্বর এখানে তুলুন। ওয়েবসাইটে সবার জন্য খোঁজা যাবে — তবে নম্বর আধা ঢাকা থাকবে; কেউ চাইলে অনুমোদনের পর ৩ মিনিটের জন্য পাবেন।")}
        </p>
      </header>

      <Card>
      <CardBody className="p-5">
      <form onSubmit={submit}>
        <h2 className="mb-3 font-semibold text-ink">
          {editing ? tx("তালিকা সম্পাদনা") : tx("নতুন দাতা")}
        </h2>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <FormField label={tx("নাম")} htmlFor="roster-name" required>
          <input
            id="roster-name"
            className="input"
            placeholder={tx("নাম *")}
            required
            minLength={2}
            maxLength={80}
            value={form.full_name}
            onChange={(e) => set("full_name", e.target.value)}
          />
          </FormField>
          <FormField label={tx("ফোন নম্বর")} htmlFor="roster-phone" required>
          <input
            id="roster-phone"
            className="input"
            placeholder={tx("ফোন নম্বর *")}
            required
            inputMode="tel"
            dir="ltr"
            value={form.phone}
            onChange={(e) => set("phone", e.target.value)}
          />
          </FormField>
          <FormField label={tx("রক্তের গ্রুপ")} htmlFor="roster-bg">
          <select
            id="roster-bg"
            className="input"
            value={form.blood_group}
            onChange={(e) => set("blood_group", e.target.value)}
          >
            <option value="">{tx("রক্তের গ্রুপ (জানা থাকলে)")}</option>
            {BLOOD_GROUPS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          </FormField>
          <FormField label={tx("উপজেলা / এলাকা")} htmlFor="roster-upa">
          <input
            id="roster-upa"
            className="input"
            placeholder={tx("উপজেলা / এলাকা")}
            value={form.upazila}
            onChange={(e) => set("upazila", e.target.value)}
          />
          </FormField>
          <FormField label={tx("ক্যাম্পেইন")} htmlFor="roster-camp">
          <select
            id="roster-camp"
            className="input"
            value={form.campaign_id}
            onChange={(e) => set("campaign_id", e.target.value)}
          >
            <option value="">{tx("কোনো ক্যাম্পেইনের নয় (সাধারণ তালিকা)")}</option>
            {campaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
          </FormField>
          <FormField label={tx("নোট (ঐচ্ছিক)")} htmlFor="roster-note">
          <input
            id="roster-note"
            className="input"
            placeholder={tx("নোট (ঐচ্ছিক)")}
            maxLength={200}
            value={form.note}
            onChange={(e) => set("note", e.target.value)}
          />
          </FormField>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <button className="btn-primary" disabled={busy}>
            <Plus className="mr-1 inline h-4 w-4" aria-hidden="true" />
            {editing ? tx("আপডেট করুন") : tx("যোগ করুন")}
          </button>
          <button
            type="button"
            onClick={() => setShowBulk((v) => !v)}
            className="btn-ghost"
          >
            <Upload className="mr-1 inline h-4 w-4" aria-hidden="true" />
            {tx("খাতা থেকে একসাথে")}
          </button>
          {editing && (
            <button type="button" onClick={reset} className="btn-ghost">
              <X className="mr-1 inline h-4 w-4" aria-hidden="true" />
              {tx("বাতিল")}
            </button>
          )}
        </div>
      </form>
      </CardBody>
      </Card>

      {showBulk && (
        <Card className="p-5">
        <CardBody>
          <h2 className="font-semibold text-ink">{tx("একসাথে অনেক নাম")}</h2>
          <p className="mt-1 text-xs leading-5 text-ink-2">
            {tx("প্রতি লাইনে একজন: নাম, নম্বর, গ্রুপ (ঐচ্ছিক), এলাকা (ঐচ্ছিক) — কমা দিয়ে আলাদা করে।")}
          </p>
          <FormField label={tx("নামের তালিকা")} htmlFor="roster-bulk">
          <textarea
            id="roster-bulk"
            className="input mt-3 font-mono text-xs"
            rows={6}
            dir="ltr"
            placeholder={"রহিম উদ্দিন, 01712345678, O+, সুনামগঞ্জ\nকরিম মিয়া, 01898765432"}
            value={bulk}
            onChange={(e) => setBulk(e.target.value)}
          />
          </FormField>
          <p className="mt-2 text-xs text-ink-2">
            {tx("কোন ক্যাম্পেইনের তালিকা")}:{" "}
            <strong>
              {form.campaign_id
                ? campaignTitle(form.campaign_id)
                : tx("সাধারণ তালিকা")}
            </strong>{" "}
            ({tx("উপরের ফর্মে বদলান")})
          </p>
          <button type="button" onClick={addBulk} disabled={busy} className="btn-primary mt-3">
            {tx("যোগ করুন")}
          </button>
        </CardBody>
        </Card>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <SearchField
          ariaLabel={tx("নাম, নম্বর বা এলাকা")}
          placeholder={tx("নাম, নম্বর বা এলাকা")}
          value={query}
          onChange={(value) => setQuery(value)}
          className="flex-1"
        />
        <select
          className="input sm:w-64"
          value={whichCampaign}
          onChange={(e) => setWhichCampaign(e.target.value)}
          aria-label={tx("ক্যাম্পেইন অনুযায়ী")}
        >
          <option value="">{tx("সব")}</option>
          <option value="__none__">{tx("সাধারণ তালিকা")}</option>
          {campaigns.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
      </div>

      <Card className="overflow-x-auto" role="region" aria-label={tx("সারণি — পাশে স্ক্রল করা যায়")} tabIndex={0}>
        <table className="w-full text-sm" aria-label={tx("দাতা-তালিকা")}>
          <thead>
            <tr className="border-b border-line text-left text-xs text-ink-2">
              <th scope="col" className="px-3 py-2 font-semibold">{tx("নাম")}</th>
              <th scope="col" className="px-3 py-2 font-semibold">{tx("নম্বর")}</th>
              <th scope="col" className="px-3 py-2 font-semibold">{tx("গ্রুপ")}</th>
              <th scope="col" className="px-3 py-2 font-semibold">{tx("এলাকা")}</th>
              <th scope="col" className="px-3 py-2 font-semibold">{tx("ক্যাম্পেইন")}</th>
              <th scope="col" className="px-3 py-2">
                <span className="sr-only">{tx("কাজ")}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id} className="border-b border-line last:border-0">
                <td className="px-3 py-2 font-semibold text-ink">{r.full_name}</td>
                <td className="px-3 py-2" dir="ltr">
                  <a href={`tel:${r.phone}`} className="inline-flex items-center gap-1 text-brand">
                    <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                    {r.phone}
                  </a>
                </td>
                <td className="px-3 py-2 text-ink-2">{r.blood_group ?? "—"}</td>
                <td className="px-3 py-2 text-ink-2">{r.upazila ?? "—"}</td>
                <td className="px-3 py-2 text-xs text-ink-2">{campaignTitle(r.campaign_id)}</td>
                <td className="px-3 py-2 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => startEdit(r)}
                    className="btn-ghost btn-sm text-xs"
                    aria-label={tx("সম্পাদনা")}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(r)}
                    className="btn-ghost btn-sm text-xs text-blood"
                    aria-label={tx("সরান")}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-3 py-10 text-center text-ink-3">
                  {tx("কোনো নাম নেই।")}
                </td>
              </tr>
            )}
          </tbody>
        </table>
        </Card>

      <p className="text-xs text-ink-2">
        {tx("মোট দেখানো হচ্ছে")}: {filtered.length} / {rows.length}
      </p>
    </div>
  );
}
