"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Trash2 } from "lucide-react";
import StatusBadge from "@/components/StatusBadge";
import BloodGroupBadge from "@/components/BloodGroupBadge";
import { GridSkeleton } from "@/components/ui/Skeleton";
import type { BloodRequest, Donor } from "@/lib/types";
import { donorReportRows, requestReportRows } from "@/lib/report-export";
import { exportCSV } from "@/lib/csv";
import { logActivity } from "@/lib/activity";
import DonutChart from "@/components/DonutChart";
import { getEligibility } from "@/lib/donation";
import { useTr } from "@/lib/useLang";
import { isAdminRole, isFinanceRole, isStaffRole, roleHas } from "@/lib/roles";
import { ADMIN_GROUPS } from "@/lib/adminNav";
import { ChevronRight } from "lucide-react";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { Card, CardBody } from "@/components/ui/Card";
import { Callout } from "@/components/ui/Callout";
import { Badge } from "@/components/ui/Badge";
import AdminGate from "@/components/admin/AdminGate";
import ServiceIcon from "@/components/ui/ServiceIcon";
import {
  StatCard,
  Empty,
  RequestActions,
  DonorActions,
  AdminModuleGrid,
} from "@/components/admin/OverviewParts";
import ContactInbox from "@/components/admin/ContactInbox";
import RequestsTable from "@/components/admin/RequestsTable";
import TrafficCard from "@/components/admin/TrafficCard";

type DonorListRow = Pick<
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
  | "notes"
  | "user_id"
  | "union_name"
  | "deleted_at"
  | "approved"
  | "public_visible"
  | "created_at"
> & { org_id: string | null };

type Tab = "overview" | "requests" | "donors" | "contacts";

export default function AdminPage() {
  const { t: tx, lang } = useTr();
  const en = lang === "en";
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
  const [loading, setLoading] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [role, setRole] = useState("");
  const [tab, setTab] = useState<Tab>("overview");
  const [stats, setStats] = useState({
    donors: 0,
    requests: 0,
    pending: 0,
    contacts: 0,
    completed: 0,
    volunteers: 0,
  });
  const [requests, setRequests] = useState<BloodRequest[]>([]);
  const [donors, setDonors] = useState<DonorListRow[]>([]);
  const [revealedPhones, setRevealedPhones] = useState<Record<string, string>>(
    {},
  );
  const [phoneBusyId, setPhoneBusyId] = useState<string | null>(null);
  const [phoneNotice, setPhoneNotice] = useState<string | null>(null);
  const [contacts, setContacts] = useState<any[]>([]);

  // Bulk selection
  const [selectedDonors, setSelectedDonors] = useState<Set<string>>(new Set());
  const [selectedReqs, setSelectedReqs] = useState<Set<string>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);

  const load = useCallback(async () => {
    const supabase = await getClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    setRevealedPhones({});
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
      // phase27: দলনেতা স্টাফ নন, কিন্তু তাঁর নিজের পাতা আছে — সোজা সেখানে
      if (
        roleHas(prof?.role, "teams.manage") ||
        roleHas(prof?.role, "attendance.manage")
      ) {
        router.replace("/admin/teams");
        return;
      }
      setLoading(false);
      return;
    }
    setAuthed(true);
    setRole(prof?.role ?? "");

    const [d, br, c, v] = await Promise.all([
      supabase
        .from("donors")
        .select(
          "id, full_name, blood_group, gender, age, district, upazila, area, last_donation_date, is_available, is_verified, notes, user_id, union_name, deleted_at, approved, public_visible, org_id, created_at",
        )
        .is("deleted_at", null)
        .order("approved", { ascending: true }),
      supabase
        .from("blood_requests")
        .select("*")
        .is("deleted_at", null)
        .order("created_at", { ascending: false }),
      supabase
        .from("contacts")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase.from("volunteers").select("*", { count: "exact", head: true }),
    ]);
    const reqs = (br.data as BloodRequest[]) ?? [];
    setDonors((d.data as DonorListRow[] | null) ?? []);
    setRequests(reqs);
    setContacts(c.data ?? []);
    setStats({
      donors: d.data?.length ?? 0,
      requests: reqs.length,
      pending: reqs.filter((r) =>
        ["pending", "approved"].includes((r as any).status),
      ).length,
      contacts: c.data?.length ?? 0,
      completed: reqs.filter((r) => (r as any).status === "completed").length,
      volunteers: v.count ?? 0,
    });
    setLoading(false);
  }, [getClient, router]);

  useEffect(() => {
    load();
  }, [load]);

  async function revealDonorPhone(id: string) {
    if (phoneBusyId) return;
    setPhoneNotice(null);
    if (revealedPhones[id]) {
      setRevealedPhones((current) => {
        const next = { ...current };
        delete next[id];
        return next;
      });
      return;
    }
    setPhoneBusyId(id);
    const supabase = await getClient();
    const { data, error } = await supabase.rpc("get_donor_phone", {
      p_donor_id: id,
    });
    setPhoneBusyId(null);
    if (error || typeof data !== "string") {
      setPhoneNotice(
        error?.code === "42900"
          ? tx("ফোন নম্বর দেখার সীমা অতিক্রম হয়েছে।")
          : tx("এই নম্বর দেখার অনুমতি নেই।"),
      );
      return;
    }
    setRevealedPhones((current) => ({ ...current, [id]: data }));
  }

  async function deleteContact(id: string) {
    const supabase = await getClient();
    await supabase.from("contacts").delete().eq("id", id);
    logActivity(tx("যোগাযোগ বার্তা মুছেছেন"));
    load();
  }

  // Bulk operations
  const toggleDonor = (id: string) => {
    setSelectedDonors((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  };
  const toggleReq = (id: string) => {
    setSelectedReqs((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  };
  const toggleAllDonors = () => {
    setSelectedDonors((prev) =>
      prev.size === donors.length
        ? new Set()
        : new Set(donors.map((d) => d.id)),
    );
  };
  const toggleAllReqs = () => {
    setSelectedReqs((prev) =>
      prev.size === requests.length
        ? new Set()
        : new Set(requests.map((r) => r.id)),
    );
  };

  async function bulkDeleteDonors() {
    if (selectedDonors.size === 0) return;
    const okDonors = await confirmDialog({
      title: `${selectedDonors.size} ${tx("জন দাতা মুছবেন?")}`,
      description: tx("নির্বাচিত দাতারা ট্র্যাশে যাবে — পরে ফেরত আনা যাবে।"),
      confirmLabel: tx("মুছুন"),
      tone: "danger",
    });
    if (!okDonors) return;
    setBulkBusy(true);
    const supabase = await getClient();
    const ids = Array.from(selectedDonors);
    for (const id of ids) {
      await supabase
        .from("donors")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", id);
    }
    logActivity(`${ids.length} জন দাতা bulk delete করেছেন`);
    setSelectedDonors(new Set());
    setBulkBusy(false);
    load();
  }
  async function bulkDeleteReqs() {
    if (selectedReqs.size === 0) return;
    const okReqs = await confirmDialog({
      title: `${selectedReqs.size} ${tx("টি অনুরোধ মুছবেন?")}`,
      description: tx("নির্বাচিত অনুরোধগুলো ট্র্যাশে যাবে — পরে ফেরত আনা যাবে।"),
      confirmLabel: tx("মুছুন"),
      tone: "danger",
    });
    if (!okReqs) return;
    setBulkBusy(true);
    const supabase = await getClient();
    const ids = Array.from(selectedReqs);
    for (const id of ids) {
      await supabase
        .from("blood_requests")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", id);
    }
    logActivity(`${ids.length} টি অনুরোধ bulk delete করেছেন`);
    setSelectedReqs(new Set());
    setBulkBusy(false);
    load();
  }
  if (loading)
    return (
      <div className="container-page py-12">
        <GridSkeleton count={2} />
      </div>
    );
  if (!authed)
    return (
      <AdminGate />
    );

  return (
    <div className="container-page py-10">
      <Card className="mb-6 bg-app-hero p-4 sm:p-6">
        <CardBody className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
              {tx("ব্যবস্থাপনা ড্যাশবোর্ড")}
            </h1>
            <p className="text-sm text-ink-2">
              {tx("সমিতির সম্পূর্ণ ব্যবস্থাপনা এক জায়গায়।")}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/" className="btn-outline">
              {tx("হোমে যান")}
            </Link>
            {isAdminRole(role) && (
              <Link href="/admin/settings" className="btn-primary">
                {tx("⚙️ সেটিংস")}
              </Link>
            )}
          </div>
        </CardBody>
      </Card>

      <nav className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {(["overview", "requests", "donors", "contacts"] as Tab[]).map((t) => (
          <button
            key={t}
            aria-pressed={tab === t} onClick={() => setTab(t)}
            className={`min-h-11 rounded-xl px-2 py-2 text-sm font-medium transition ${tab === t ? "bg-brand-600 text-white" : "bg-surface text-ink-2 ring-1 ring-line hover:bg-tint"}`}
          >
            {t === "overview"
              ? tx("ওভারভিউ")
              : t === "requests"
                ? `${tx("অনুরোধ")} (${requests.length})`
                : t === "donors"
                  ? `${tx("দাতা")} (${donors.length})`
                  : `${tx("বার্তা")} (${contacts.length})`}
          </button>
        ))}
      </nav>

      {tab === "overview" && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <StatCard
              icon="Droplet"
              label={tx("মোট রক্তদাতা")}
              value={stats.donors}
              tone="brand"
            />
            <StatCard
              icon="ClipboardList"
              label={tx("মোট অনুরোধ")}
              value={stats.requests}
              tone="warning"
            />
            <StatCard
              icon="Clock"
              label={tx("চলমান অনুরোধ")}
              value={stats.pending}
              tone="blood"
            />
            <StatCard
              icon="CircleCheck"
              label={tx("সম্পন্ন")}
              value={stats.completed}
              tone="success"
            />
            <StatCard
              icon="Mail"
              label={tx("যোগাযোগ বার্তা")}
              value={stats.contacts}
              tone="brand"
            />
            <StatCard
              icon="HeartHandshake"
              label={tx("স্বেচ্ছাসেবক")}
              value={stats.volunteers}
              tone="brand"
            />
          </div>

          <AdminModuleGrid role={role} />

          <TrafficCard role={role} />

          <Card className="mt-6 p-6">
            <CardBody>
            <h2 className="mb-4 font-semibold text-ink">
              {tx("রক্তের গ্রুপ অনুযায়ী দাতা বিতরণ")}
            </h2>
            {(() => {
              const m = new Map<string, number>();
              donors.forEach((d) =>
                m.set(d.blood_group, (m.get(d.blood_group) ?? 0) + 1),
              );
              const data = Array.from(m, ([label, value]) => ({
                label,
                value,
              })).sort((a, b) => b.value - a.value);
              return data.length ? (
                <DonutChart data={data} />
              ) : (
                <p className="text-sm text-ink-3">{tx("কোনো দাতা নেই।")}</p>
              );
            })()}
            </CardBody>
          </Card>
        </>
      )}

      {tab === "requests" && (
        <RequestsTable
          requests={requests}
          selected={selectedReqs}
          bulkBusy={bulkBusy}
          tx={tx}
          onToggle={toggleReq}
          onToggleAll={toggleAllReqs}
          onBulkDelete={bulkDeleteReqs}
          onExport={() => exportCSV("blood-requests.csv", requestReportRows(requests))}
          onChanged={load}
        />
      )}

      {tab === "donors" && (
        <Card className="overflow-hidden">
        <CardBody className="p-0">
          {/* Bulk action bar */}
          {selectedDonors.size > 0 && (
            <div className="flex items-center justify-between border-b border-line bg-tint p-3">
              <span className="text-sm font-medium text-brand">
                {selectedDonors.size} {tx("জন নির্বাচিত")}
              </span>
              <button
                onClick={bulkDeleteDonors}
                disabled={bulkBusy}
                className="btn-ghost btn-sm text-xs text-blood"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden /> Bulk Delete
              </button>
            </div>
          )}
          <div className="flex justify-end border-b border-line p-3">
            <button
              onClick={() => exportCSV("donors.csv", donorReportRows(donors))}
              className="btn-outline btn-sm text-xs"
            >
              {tx("⬇️ CSV ডাউনলোড")}
            </button>
          </div>
          {phoneNotice && (
            <Callout tone="warning" className="mx-3 my-2">
              {phoneNotice}
            </Callout>
          )}
          <div
            role="region"
            aria-label={tx("সারণি — পাশে স্ক্রল করা যায়")}
            tabIndex={0}
            className="overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
          >
            <table className="w-full text-sm">
              <caption className="sr-only">{tx("সাম্প্রতিক রক্তদাতা তালিকা")}</caption>
              <thead className="bg-surface-2 text-left text-xs uppercase text-ink-3">
                <tr>
                  <th scope="col" className="p-3">
                    <input
                      type="checkbox"
                      checked={
                        selectedDonors.size === donors.length &&
                        donors.length > 0
                      }
                      onChange={toggleAllDonors}
                      aria-label={tx("সব দাতা নির্বাচন করুন")}
                      className="h-4 w-4 rounded border-line-strong text-brand"
                    />
                  </th>
                  <th scope="col" className="p-3">{tx("নাম")}</th>
                  <th scope="col" className="p-3">{tx("গ্রুপ")}</th>
                  <th scope="col" className="p-3">{tx("এলাকা")}</th>
                  <th scope="col" className="p-3">{tx("ফোন")}</th>
                  <th scope="col" className="p-3">{tx("স্ট্যাটাস")}</th>
                  <th scope="col" className="p-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {donors.map((d) => (
                  <tr
                    key={d.id}
                    className={selectedDonors.has(d.id) ? "bg-tint/50" : ""}
                  >
                    <td className="p-3">
                      <input
                        type="checkbox"
                        checked={selectedDonors.has(d.id)}
                        onChange={() => toggleDonor(d.id)}
                        aria-label={`${tx("নির্বাচন করুন")} — ${d.full_name ?? ""}`}
                        className="h-4 w-4 rounded border-line-strong text-brand"
                      />
                    </td>
                    <td className="p-3 font-medium text-ink">
                      {d.full_name}
                      <div className="mt-1 text-xs text-ink-2">
                        {d.is_verified ? (en ? "✓ Verified" : "✓ যাচাইকৃত") : (en ? "Not verified" : "যাচাই হয়নি")}
                        {d.approved && (en ? " · Approved" : " · অনুমোদিত")}
                        {d.public_visible ? (en ? " · Public setting on" : " · প্রকাশ চালু") : (en ? " · Private" : " · ব্যক্তিগত")}
                      </div>
                      {!d.approved && (
                        <Badge tone="warning" className="ml-1">
                          {tx("⏳ অপেক্ষমাণ")}
                        </Badge>
                      )}
                    </td>
                    <td className="p-3">
                      <span className="font-semibold">{d.blood_group}</span>
                    </td>
                    <td className="p-3 text-ink-2">{d.upazila}</td>
                    <td className="p-3 text-ink-2">
                      <button
                        type="button"
                        onClick={() => revealDonorPhone(d.id)}
                        disabled={phoneBusyId !== null && phoneBusyId !== d.id}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs hover:bg-tint hover:text-brand"
                      >
                        {phoneBusyId === d.id ? (
                          tx("লোড হচ্ছে…")
                        ) : revealedPhones[d.id] ? (
                          <>
                            <EyeOff className="h-3 w-3" />
                            {revealedPhones[d.id]}
                          </>
                        ) : (
                          <>
                            <Eye className="h-3 w-3" />
                            {tx("নম্বর দেখুন")}
                          </>
                        )}
                      </button>
                    </td>
                    <td className="p-3">
                      {d.is_available ? (
                        <span className="text-success">
                          {!d.last_donation_date ? (en ? "Willing · date unknown" : "আগ্রহী · তারিখ অজানা")
                            : getEligibility(d.last_donation_date).eligible ? (en ? "Willing" : "আগ্রহী")
                            : (en ? "Waiting period" : "অপেক্ষার সময় চলছে")}
                        </span>
                      ) : (
                        <span className="text-ink-3">{tx("অনুপস্থিত")}</span>
                      )}
                    </td>
                    <td className="p-3 text-right">
                      <DonorActions donor={d} onChanged={load} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardBody>
        </Card>
      )}

      {tab === "contacts" && (
        <ContactInbox contacts={contacts} onDelete={deleteContact} tx={tx} />
      )}
    </div>
  );
}

