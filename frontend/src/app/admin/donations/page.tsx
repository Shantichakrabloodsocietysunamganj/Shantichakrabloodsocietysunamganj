"use client";

import { useEffect, useState, useCallback } from "react";
import { ListSkeleton } from "@/components/ui/Skeleton";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { todayDateOnly } from "@/lib/date";
import { getBrowserClient } from "@/lib/supabase/lazy";
import { isStaffRole } from "@/lib/roles";
import BloodGroupBadge from "@/components/BloodGroupBadge";
import { logActivity } from "@/lib/activity";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { Card, CardBody } from "@/components/ui/Card";
import { FormField } from "@/components/ui/FormField";
import { useTr } from "@/lib/useLang";
import { useToast } from "@/components/Toast";
import { dbErrorMessage } from "@/lib/dbError";
import { fmtDate } from "@/lib/format";
import AdminGate from "@/components/admin/AdminGate";

export default function AdminDonationsPage() {
  const { t: tx, lang } = useTr();
  const confirmAction = useConfirm();
  const toast = useToast();
  const [pageSize, setPageSize] = useState(50);
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [donors, setDonors] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [form, setForm] = useState({
    donor_id: "",
    units: 1,
    donated_at: todayDateOnly(),
    note: "",
  });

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
    if (!isStaffRole(prof?.role)) {
      setReady(true);
      return;
    }
    setAuthed(true);
    const [d, dons] = await Promise.all([
      supabase
        .from("donors")
        .select("id, full_name, blood_group")
        .is("deleted_at", null)
        .order("full_name"),
      supabase
        .from("donations")
        .select(
          "id, units, donated_at, note, donor:donors(full_name, blood_group)",
        )
        .order("donated_at", { ascending: false })
        .order("id").limit(pageSize),
    ]);
    setDonors(d.data ?? []);
    setItems(dons.data ?? []);
    setReady(true);
  }, [router, pageSize]);

  useEffect(() => {
    load();
  }, [load]);

  async function record(e: React.FormEvent) {
    const supabase = await getBrowserClient();
    e.preventDefault();
    if (!form.donated_at || form.donated_at > todayDateOnly()) {
      toast("error", lang === "en" ? "Choose today or an earlier date." : "আজ বা আগের কোনো তারিখ দিন।");
      return;
    }
    const { error } = await supabase.from("donations").insert({
      donor_id: form.donor_id,
      units: Number(form.units),
      donated_at: form.donated_at,
      note: form.note || null,
    });
    if (error) {
      toast("error", dbErrorMessage(error, lang));
      return;
    }
    // Compatibility path for sites that have not yet installed the history trigger.
    if (process.env.NEXT_PUBLIC_DONATION_HISTORY_SYNC !== "true") {
      // দাতার সর্বশেষ রক্তদানের তারিখ আপডেট
      const { error: dateError } = await supabase
        .from("donors")
        .update({ last_donation_date: form.donated_at })
        .eq("id", form.donor_id)
        .or(`last_donation_date.is.null,last_donation_date.lt.${form.donated_at}`);
      if (dateError) toast("error", lang === "en" ? "Donation saved, but the last date could not be updated. Do not submit again." : "রক্তদান সংরক্ষিত হয়েছে, কিন্তু শেষ তারিখ আপডেট হয়নি। আবার জমা দেবেন না।");
    }
    const dn = donors.find((x) => x.id === form.donor_id);
    logActivity(tx("রক্তদান রেকর্ড করেছেন"), dn?.full_name);
    setForm({
      donor_id: "",
      units: 1,
      donated_at: todayDateOnly(),
      note: "",
    });
    load();
  }
  async function remove(id: string) {
    const supabase = await getBrowserClient();
    if (!await confirmAction({
      title: lang === "en" ? "Delete donation record?" : "রক্তদানের রেকর্ড মুছবেন?",
      description: lang === "en" ? "This changes certificate totals. Review the donor’s last donation date separately." : "সনদের হিসাব বদলে যাবে। দাতার শেষ রক্তদানের তারিখ আলাদাভাবে যাচাই করুন।",
      tone: "danger", confirmLabel: lang === "en" ? "Delete" : "মুছুন",
    })) return;
    const { error } = await supabase.from("donations").delete().eq("id", id).select("id").single();
    if (error) {
      toast("error", dbErrorMessage(error, lang));
      return;
    }
    logActivity(tx("রক্তদান রেকর্ড মুছেছেন"));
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
          {tx("রক্তদানের রেকর্ড")}
        </h1>
      </header>

      <Card className="mb-6">
      <CardBody className="p-5">
      <form onSubmit={record}>
        <h2 className="mb-3 font-semibold text-ink">
          {tx("নতুন রক্তদান রেকর্ড করুন")}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <FormField label={tx("রক্তদাতা")} htmlFor="don-donor">
          <select
            id="don-donor"
            className="input"
            required
            value={form.donor_id}
            onChange={(e) => setForm({ ...form, donor_id: e.target.value })}
          >
            <option value="">{tx("রক্তদাতা নির্বাচন করুন")}</option>
            {donors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.full_name} ({d.blood_group})
              </option>
            ))}
          </select>
          </FormField>
          <FormField label={tx("ইউনিট")} htmlFor="don-units">
          <input
            id="don-units"
            type="number"
            min={1}
            max={10}
            className="input"
            placeholder={tx("ইউনিট")}
            value={form.units}
            onChange={(e) =>
              setForm({ ...form, units: Number(e.target.value) })
            }
          />
          </FormField>
          <FormField label={tx("তারিখ")} htmlFor="don-date">
          <input
            id="don-date"
            type="date" max={todayDateOnly()}
            className="input"
            value={form.donated_at}
            onChange={(e) => setForm({ ...form, donated_at: e.target.value })}
          />
          </FormField>
          <FormField label={tx("নোট (ঐচ্ছিক)")} htmlFor="don-note">
          <input
            id="don-note"
            className="input"
            placeholder={tx("নোট (ঐচ্ছিক)")}
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
          />
          </FormField>
        </div>
        <button className="btn-primary mt-3">{tx("রেকর্ড করুন")}</button>
      </form>
      </CardBody>
      </Card>

      <div className="space-y-2">
        {items.map((it) => (
          <Card key={it.id} className="flex items-center justify-between gap-3 p-4">
          <CardBody>
            <div className="flex items-center gap-3">
              {it.donor && (
                <BloodGroupBadge group={it.donor.blood_group} size="sm" />
              )}
              <div>
                <p className="font-medium text-ink">
                  {it.donor?.full_name ?? tx("অজানা দাতা")} • {it.units}{" "}
                  {tx("ইউনিট")}
                </p>
                <p className="text-xs text-ink-3">
                  {fmtDate(it.donated_at, lang)}
                  {it.note && ` • ${it.note}`}
                </p>
              </div>
            </div>
            <button
              aria-label={lang === "en" ? "Delete donation record" : "রক্তদানের রেকর্ড মুছুন"}
              onClick={() => remove(it.id)}
              className="btn-ghost btn-sm text-xs text-blood"
            >
              ✕
            </button>
          </CardBody>
          </Card>
        ))}
        {items.length === 0 && (
          <p className="text-center text-sm text-ink-3">
            {tx("এখনো কোনো রক্তদান রেকর্ড নেই।")}
          </p>
        )}
      </div>
      {items.length === pageSize && pageSize < 1000 && (
        <button type="button" className="btn-outline mt-4 min-h-11" onClick={() => setPageSize(n => n + 50)}>
          {lang === "en" ? "Load older records" : "পুরোনো রেকর্ড দেখুন"}
        </button>
      )}
    </div>
  );
}
