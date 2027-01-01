"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ListSkeleton } from "@/components/ui/Skeleton";
import { Card, CardBody } from "@/components/ui/Card";
import { Callout } from "@/components/ui/Callout";
import { FormField } from "@/components/ui/FormField";
import AdminGate from "@/components/admin/AdminGate";
import { roleHas } from "@/lib/roles";
import { useTr } from "@/lib/useLang";
import { num } from "@/lib/format";
import { archiveOrgArea, fetchAreaStats, saveOrgArea } from "@/lib/org-data";
import { areaLevelLabel, type AreaLevel, type AreaStats } from "@/lib/org";

const LEVELS: AreaLevel[] = ["district", "upazila", "union", "branch"];
const RANK: Record<string, number> = { district: 1, upazila: 2, union: 3, branch: 4 };

const EMPTY_FORM = {
  id: null as string | null,
  level: "upazila" as string,
  name_bn: "",
  name_en: "",
  parent_id: "",
  is_branch: false,
};

export default function AdminAreasPage() {
  const { t: tx, lang } = useTr();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [rows, setRows] = useState<AreaStats[]>([]);
  const [failed, setFailed] = useState(false);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [doneMsg, setDoneMsg] = useState("");
  const [archivingId, setArchivingId] = useState<string | null>(null);
  const [showInactive, setShowInactive] = useState(false);

  const load = useCallback(async () => {
    const { getBrowserClient } = await import("@/lib/supabase/lazy");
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
    if (!roleHas(prof?.role, "areas.manage")) {
      setReady(true);
      return;
    }
    setAuthed(true);
    const data = await fetchAreaStats();
    if (data.length === 0) setFailed(true);
    setRows(data);
    setReady(true);
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  const parentOptions = useMemo(() => {
    const rank = RANK[form.level] ?? 2;
    return rows.filter((r) => (RANK[r.level] ?? 9) < rank && r.id !== form.id);
  }, [rows, form.level, form.id]);

  const visible = useMemo(
    () => rows.filter((r) => showInactive || r.is_active),
    [rows, showInactive],
  );

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setDoneMsg("");
    const res = await saveOrgArea({
      id: form.id,
      level: form.level,
      name_bn: form.name_bn,
      name_en: form.name_en,
      parent_id: form.level === "district" ? null : form.parent_id || null,
      is_branch: form.is_branch,
    });
    setSaving(false);
    if (!res.ok) {
      setError(res.error ?? tx("সংরক্ষণ করা যায়নি।"));
      return;
    }
    setDoneMsg(tx("এলাকা সংরক্ষণ করা হয়েছে।"));
    setForm({ ...EMPTY_FORM });
    load();
  }

  async function archive(id: string) {
    setError("");
    const res = await archiveOrgArea(id);
    if (!res.ok) {
      setError(res.error ?? tx("সংরক্ষণ করা যায়নি।"));
      return;
    }
    setArchivingId(null);
    load();
  }

  if (!ready) return <ListSkeleton />;
  if (!authed) return <AdminGate />;

  const shownCount = visible.length;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
          {tx("এলাকা ও শাখা ব্যবস্থাপনা")}
        </h1>
        <p className="mt-1 text-sm text-ink-2">
          {tx("জেলা, উপজেলা, ইউনিয়ন ও শাখা — এলাকাভিত্তিক দাতা, স্বেচ্ছাসেবক, অনুরোধ ও কর্মসূচির হিসাব।")}
        </p>
      </header>

      {failed && (
        <Callout tone="blood">{tx("এলাকার তথ্য লোড করা যায়নি। পরে আবার চেষ্টা করুন।")}</Callout>
      )}
      {error && <Callout tone="blood">{error}</Callout>}
      {doneMsg && <Callout tone="info">{doneMsg}</Callout>}

      <Card>
        <CardBody className="p-5">
          <h2 className="font-display text-lg font-bold text-ink">
            {form.id ? tx("এলাকা সম্পাদনা") : tx("নতুন এলাকা যোগ করুন")}
          </h2>
          <form onSubmit={submit} className="mt-4 grid gap-4 sm:grid-cols-2">
            <FormField label={tx("ধরন")} htmlFor="area-level">
              <select
                id="area-level"
                className="input"
                value={form.level}
                onChange={(e) => setForm({ ...form, level: e.target.value, parent_id: "" })}
              >
                {LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {tx(areaLevelLabel(l))}
                  </option>
                ))}
              </select>
            </FormField>
            {form.level !== "district" && (
              <FormField label={tx("উপরের এলাকা")} htmlFor="area-parent">
                <select
                  id="area-parent"
                  className="input"
                  value={form.parent_id}
                  onChange={(e) => setForm({ ...form, parent_id: e.target.value })}
                >
                  <option value="">{tx("নির্বাচন করুন")}</option>
                  {parentOptions.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name_bn} ({tx(areaLevelLabel(a.level))})
                    </option>
                  ))}
                </select>
              </FormField>
            )}
            <FormField label={tx("নাম (বাংলা) *")} htmlFor="area-name-bn" required>
              <input
                id="area-name-bn"
                required
                className="input"
                value={form.name_bn}
                onChange={(e) => setForm({ ...form, name_bn: e.target.value })}
              />
            </FormField>
            <FormField label={tx("নাম (English)")} htmlFor="area-name-en">
              <input
                id="area-name-en"
                className="input"
                value={form.name_en}
                onChange={(e) => setForm({ ...form, name_en: e.target.value })}
              />
            </FormField>
            <label className="flex min-h-11 items-center gap-2 text-sm text-ink">
              <input
                type="checkbox"
                className="h-5 w-5"
                checked={form.is_branch}
                onChange={(e) => setForm({ ...form, is_branch: e.target.checked })}
              />
              {tx("অফিসিয়াল শাখা হিসেবে চিহ্নিত করুন")}
            </label>
            <div className="flex flex-wrap items-end gap-2">
              <button type="submit" disabled={saving} className="btn-blood min-h-11">
                {saving ? tx("সংরক্ষণ হচ্ছে…") : tx("সংরক্ষণ করুন")}
              </button>
              {form.id && (
                <button
                  type="button"
                  className="btn-outline min-h-11"
                  onClick={() => setForm({ ...EMPTY_FORM })}
                >
                  {tx("বাতিল")}
                </button>
              )}
            </div>
          </form>
        </CardBody>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold text-ink">
          {tx("এলাকাভিত্তিক হিসাব")} ({num(shownCount, lang)})
        </h2>
        <label className="flex min-h-11 items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            className="h-5 w-5"
            checked={showInactive}
            onChange={(e) => setShowInactive(e.target.checked)}
          />
          {tx("সংরক্ষিত এলাকাও দেখান")}
        </label>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm" aria-label={tx("এলাকাভিত্তিক হিসাব")}>
          <thead>
            <tr className="border-b border-line text-ink-2">
              <th scope="col" className="px-3 py-2">{tx("এলাকা")}</th>
              <th scope="col" className="px-3 py-2">{tx("ধরন")}</th>
              <th scope="col" className="px-3 py-2">{tx("দাতা")}</th>
              <th scope="col" className="px-3 py-2">{tx("স্বেচ্ছাসেবক")}</th>
              <th scope="col" className="px-3 py-2">{tx("রক্তের অনুরোধ")}</th>
              <th scope="col" className="px-3 py-2">{tx("রক্তদান")}</th>
              <th scope="col" className="px-3 py-2">{tx("কর্মসূচি")}</th>
              <th scope="col" className="px-3 py-2">{tx("দল")}</th>
              <th scope="col" className="px-3 py-2">{tx("কার্য")}</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((a) => (
              <tr key={a.id} className="border-b border-line align-top">
                <td className="px-3 py-2 font-semibold text-ink">
                  {a.name_bn}
                  {a.name_en && <span className="block text-xs font-normal text-ink-3">{a.name_en}</span>}
                  {a.is_branch && (
                    <span className="mt-1 inline-block rounded-full bg-tint px-2 py-0.5 text-xs font-semibold text-brand">
                      {tx("শাখা")}
                    </span>
                  )}
                  {!a.is_active && (
                    <span className="mt-1 inline-block rounded-full bg-surface-3 px-2 py-0.5 text-xs font-semibold text-ink-2">
                      {tx("সংরক্ষিত")}
                    </span>
                  )}
                </td>
                <td className="px-3 py-2 text-ink-2">{tx(areaLevelLabel(a.level))}</td>
                <td className="px-3 py-2">{num(a.donors, lang)}</td>
                <td className="px-3 py-2">{num(a.volunteers, lang)}</td>
                <td className="px-3 py-2">{num(a.requests, lang)}</td>
                <td className="px-3 py-2">{num(a.donations, lang)}</td>
                <td className="px-3 py-2">{num(a.campaigns, lang)}</td>
                <td className="px-3 py-2">{num(a.teams, lang)}</td>
                <td className="px-3 py-2">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="btn-outline min-h-11"
                      onClick={() =>
                        setForm({
                          id: a.id,
                          level: a.level,
                          name_bn: a.name_bn,
                          name_en: a.name_en ?? "",
                          parent_id: a.parent_id ?? "",
                          is_branch: a.is_branch,
                        })
                      }
                    >
                      {tx("সম্পাদনা")}
                    </button>
                    {a.is_active &&
                      (archivingId === a.id ? (
                        <button
                          type="button"
                          className="btn-blood min-h-11"
                          onClick={() => archive(a.id)}
                        >
                          {tx("নিশ্চিত করুন")}
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn-ghost min-h-11 text-blood"
                          onClick={() => setArchivingId(a.id)}
                        >
                          {tx("সংরক্ষণ করুন")}
                        </button>
                      ))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {visible.length === 0 && (
        <p className="text-center text-sm text-ink-3">{tx("কোনো এলাকা নেই।")}</p>
      )}
    </div>
  );
}
