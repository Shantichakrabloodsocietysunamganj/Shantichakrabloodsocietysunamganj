"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { exportCSV } from "@/lib/csv";
import type { BloodRequest, Donor } from "@/lib/types";
import { site } from "@/data/site";
import { useTr } from "@/lib/useLang";
import { fmtDate } from "@/lib/format";
import { roleHas } from "@/lib/roles";
import AdminGate from "@/components/admin/AdminGate";

type ReportDonor = Pick<
  Donor,
  | "id"
  | "full_name"
  | "blood_group"
  | "gender"
  | "age"
  | "district"
  | "upazila"
  | "area"
  | "last_donation_date"
  | "is_available"
  | "is_verified"
  | "approved"
  | "created_at"
> & { org_id: string | null };

export default function AdminReportsPage() {
  const { t: tx, lang } = useTr();
  const supabase = createClient();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [donors, setDonors] = useState<ReportDonor[]>([]);
  const [requests, setRequests] = useState<BloodRequest[]>([]);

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
    if (!roleHas(prof?.role, "finance.read")) {
      setReady(true);
      return;
    }
    setAuthed(true);
    const [d, r] = await Promise.all([
      supabase
        .from("donors")
        .select(
          "id, full_name, blood_group, gender, age, district, upazila, area, last_donation_date, is_available, is_verified, approved, created_at, org_id",
        )
        .is("deleted_at", null),
      supabase
        .from("blood_requests")
        .select("*")
        .order("created_at", { ascending: false }),
    ]);
    setDonors((d.data as ReportDonor[] | null) ?? []);
    setRequests((r.data as BloodRequest[]) ?? []);
    setReady(true);
  }, [supabase, router]);

  useEffect(() => {
    load();
  }, [load]);

  if (!ready)
    return (
      <div className="py-16 text-center text-ink-3">{tx("লোড হচ্ছে…")}</div>
    );
  if (!authed)
    return (
      <AdminGate />
    );

  const completed = requests.filter(
    (r) => (r as any).status === "completed",
  ).length;

  return (
    <div className="space-y-5">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
          {tx("রিপোর্ট")}
        </h1>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => exportCSV("donors.csv", donors)}
            className="btn-outline btn-sm text-xs"
          >
            {tx("দাতা CSV")}
          </button>
          <button
            onClick={() => exportCSV("blood-requests.csv", requests)}
            className="btn-outline btn-sm text-xs"
          >
            {tx("অনুরোধ CSV")}
          </button>
          <button
            onClick={() => window.print()}
            className="btn-primary btn-sm text-xs"
          >
            {tx("PDF হিসেবে সেভ করুন")}
          </button>
        </div>
      </header>

      <div className="card p-8">
        <div className="border-b border-line pb-4 text-center">
          <h2 className="text-2xl font-bold text-brand">
            {tx(site.name)}
          </h2>
          <p className="text-sm text-ink-2">
            {tx("সারসংক্ষেপ রিপোর্ট •")} {fmtDate(new Date(), lang)}
          </p>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Box label={tx("মোট রক্তদাতা")} value={donors.length} />
          <Box label={tx("মোট অনুরোধ")} value={requests.length} />
          <Box label={tx("সম্পন্ন অনুরোধ")} value={completed} />
          <Box label={tx("Requests marked completed")} value={completed} />
        </div>

        <div className="mt-8">
          <h3 className="mb-2 font-bold text-ink">
            {tx("রক্তের গ্রুপ অনুযায়ী দাতা")}
          </h3>
          <table className="w-full border-collapse text-sm">
            <caption className="sr-only">{tx("রক্তের গ্রুপ অনুযায়ী দাতার সংখ্যা")}</caption>
            <thead>
              <tr className="bg-surface-2 text-left">
                <th scope="col" className="border border-line p-2">{tx("গ্রুপ")}</th>
                <th scope="col" className="border border-line p-2">{tx("সংখ্যা")}</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(
                donors.reduce(
                  (m, d) => {
                    m[d.blood_group] = (m[d.blood_group] ?? 0) + 1;
                    return m;
                  },
                  {} as Record<string, number>,
                ),
              )
                .sort((a, b) => (b[1] as number) - (a[1] as number))
                .map(([g, c]) => (
                  <tr key={g}>
                    <td className="border border-line p-2 font-medium">{g}</td>
                    <td className="border border-line p-2">{c as number}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        <div className="mt-6">
          <h3 className="mb-2 font-bold text-ink">
            {tx("সাম্প্রতিক অনুরোধ (সর্বোচ্চ ১০)")}
          </h3>
          <table className="w-full border-collapse text-sm">
            <caption className="sr-only">{tx("সাম্প্রতিক রক্তের অনুরোধ")}</caption>
            <thead>
              <tr className="bg-surface-2 text-left">
                <th scope="col" className="border border-line p-2">{tx("রোগী")}</th>
                <th scope="col" className="border border-line p-2">{tx("গ্রুপ")}</th>
                <th scope="col" className="border border-line p-2">{tx("হাসপাতাল")}</th>
                <th scope="col" className="border border-line p-2">{tx("স্ট্যাটাস")}</th>
              </tr>
            </thead>
            <tbody>
              {requests.slice(0, 10).map((r) => (
                <tr key={r.id}>
                  <td className="border border-line p-2">{r.patient_name}</td>
                  <td className="border border-line p-2">{r.blood_group}</td>
                  <td className="border border-line p-2">{r.hospital}</td>
                  <td className="border border-line p-2">
                    {(r as any).status ?? "pending"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function Box({
  label,
  value,
  suffix = "",
}: {
  label: string;
  value: number;
  suffix?: string;
}) {
  return (
    <div className="rounded-xl border border-line bg-surface-2 p-4 text-center">
      <p className="text-2xl font-bold text-brand">
        {value.toLocaleString("bn-BD")}
        {suffix}
      </p>
      <p className="text-xs text-ink-2">{label}</p>
    </div>
  );
}
