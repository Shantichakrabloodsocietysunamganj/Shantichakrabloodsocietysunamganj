"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { ListSkeleton } from "@/components/ui/Skeleton";
import { getEligibility } from "@/lib/donation";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { donorReportRows, requestReportRows } from "@/lib/report-export";
import { exportCSV } from "@/lib/csv";
import type { BloodRequest, Donor } from "@/lib/types";
import { site } from "@/data/site";
import { useTr } from "@/lib/useLang";
import { numLocaleOf } from "@/lib/format";
import { fmtDate } from "@/lib/format";
import { roleHas } from "@/lib/roles";
import AdminGate from "@/components/admin/AdminGate";
import { Card, CardBody } from "@/components/ui/Card";
import { Callout } from "@/components/ui/Callout";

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
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  const [shown, setShown] = useState(10);
  const [failed, setFailed] = useState(false);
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
        .select("id, patient_name, blood_group, hospital, status, created_at")
        .is("deleted_at", null)
        .order("created_at", { ascending: false }),
    ]);
    if (d.error || r.error) {
      setFailed(true);
      setReady(true);
      return;
    }
    setDonors((d.data as ReportDonor[] | null) ?? []);
    setRequests((r.data as BloodRequest[]) ?? []);
    setReady(true);
  }, [supabase, router]);

  useEffect(() => {
    load();
  }, [load]);

  if (!ready)
    return (
      <ListSkeleton />
    );
  if (!authed)
    return (
      <AdminGate />
    );

  if (failed) return <Callout tone="blood">{lang === "en" ? "Report unavailable. Reload to retry." : "রিপোর্ট লোড হয়নি। আবার পেইজটি খুলুন।"}</Callout>;
  const en = lang === "en";
  const completed = requests.filter(
    (r) => (r as any).status === "completed",
  ).length;

  return (
    <div className="space-y-5">
      <Callout tone="info">{en ? "CSV exports include only reporting categories and record references from data you can access. Names, contact details, notes and medical history are excluded. Exports may be incomplete due to server row limits. Keep downloaded files private and delete them when no longer needed." : "CSV-তে কেবল আপনার অনুমোদিত তথ্যের রিপোর্টিং ক্যাটাগরি ও রেকর্ডের পরিচিতি থাকে। নাম, যোগাযোগ, নোট ও চিকিৎসার ইতিহাস থাকে না। সার্ভারের সীমার কারণে সব সারি নাও থাকতে পারে। ডাউনলোড করা ফাইল গোপন রাখুন ও প্রয়োজন শেষে মুছে দিন।"}</Callout>
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
          {tx("রিপোর্ট")}
        </h1>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => exportCSV("donors.csv", donorReportRows(donors))}
            className="btn-outline btn-sm text-xs"
          >
            {tx("দাতা CSV")}
          </button>
          <button
            onClick={() => exportCSV("blood-requests.csv", requestReportRows(requests))}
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

      <Card className="min-w-0 p-4 sm:p-8">
      <CardBody>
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
          <Box label={en ? "Verified donors" : "যাচাইকৃত দাতা"} value={donors.filter(d => d.is_verified).length} />
        </div>
        <section className="mt-6 rounded-xl border border-line p-4">
          <h3 className="font-bold">{en ? "Donor records to review" : "দাতার যে তথ্যগুলো পর্যালোচনা দরকার"}</h3>
          <p className="text-sm text-ink-2">{en ? "Archived donors and requests are excluded from this report and CSV files." : "রিপোর্ট ও CSV থেকে আর্কাইভ করা দাতা ও আবেদন বাদ দেওয়া হয়েছে।"}</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <Box label={en ? "Not verified" : "যাচাই হয়নি"} value={donors.filter(d => !d.is_verified).length} />
            <Box label={en ? "No last donation date" : "শেষ রক্তদানের তারিখ নেই"} value={donors.filter(d => !d.last_donation_date).length} />
            <Box label={en ? "Available during waiting period" : "অপেক্ষার সময়েও উপলব্ধ চিহ্নিত"} value={donors.filter(d => d.is_available && !getEligibility(d.last_donation_date).eligible).length} />
          </div>
        </section>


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

        <div
          role="region"
          aria-label={tx("সারণি — পাশে স্ক্রল করা যায়")}
          tabIndex={0}
          className="mt-6 overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
        >
          <h3 className="mb-2 font-bold text-ink">
            {en ? "Recent requests" : "সাম্প্রতিক অনুরোধ"}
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
              {!requests.length && <tr><td colSpan={4} className="p-4 text-center">{en ? "No current requests" : "বর্তমানে কোনো আবেদন নেই"}</td></tr>}
              {requests.slice(0, shown).map((r) => (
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
          {shown < requests.length && <button type="button" className="btn-outline mt-3 print:hidden" onClick={() => setShown(n => n+10)}>
            {en ? "Show older requests" : "পুরোনো আবেদন দেখুন"} ({shown}/{requests.length})
          </button>}
        </div>
        </CardBody>
        </Card>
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
  const { lang } = useTr();
  return (
    <div className="rounded-xl border border-line bg-surface-2 p-4 text-center">
      <p className="text-2xl font-bold text-brand">
        {value.toLocaleString(numLocaleOf(lang))}
        {suffix}
      </p>
      <p className="text-xs text-ink-2">{label}</p>
    </div>
  );
}
