"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import { GridSkeleton } from "@/components/ui/Skeleton";
import ServiceIcon from "@/components/ui/ServiceIcon";
import MyProfileCard from "@/components/dashboard/MyProfileCard";
import QuickActions from "@/components/dashboard/QuickActions";
import ActiveRequests from "@/components/dashboard/ActiveRequests";
import AlertSettings from "@/components/dashboard/AlertSettings";
import TodayTasks from "@/components/dashboard/TodayTasks";
import { roleLabelBn } from "@/lib/roles";
import BloodGroupBadge from "@/components/BloodGroupBadge";
import StatusBadge from "@/components/StatusBadge";
import { Heart } from "lucide-react";
import type { Donor, BloodRequest } from "@/lib/types";
import { useTr } from "@/lib/useLang";
import {
  badgeOf,
  NextDonationCard,
  NoDonor,
  DonorProfile,
  MyDonations,
  MyRequests,
} from "@/components/dashboard/DonorPanels";

export default function DashboardPage() {
  const { t: tx, lang } = useTr();
  const supabase = createClient();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);
  const [donor, setDonor] = useState<Donor | null>(null);
  const [requests, setRequests] = useState<BloodRequest[]>([]);
  const [donations, setDonations] = useState<any[]>([]);
  const [tab, setTab] = useState<"profile" | "account" | "requests" | "donations">("profile");

  const load = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }
    const [{ data: p }, { data: d }, { data: r }] = await Promise.all([
      supabase
        .from("profiles")
        .select(
          "id, full_name, avatar_url, role, is_verified, created_at, updated_at, org_id, member_no, blood_group, address, upazila, joined_at, is_active",
        )
        .eq("id", user.id)
        .single(),
      supabase
        .from("donors")
        .select(
          "id, user_id, full_name, blood_group, gender, age, district, upazila, union_name, area, photo_url, last_donation_date, is_available, is_verified, notes, approved, public_visible, deleted_at, created_at",
        )
        .eq("user_id", user.id)
        .is("deleted_at", null)
        .maybeSingle(),
      supabase
        .from("blood_requests")
        .select("*")
        .eq("requested_by", user.id)
        .order("created_at", { ascending: false }),
    ]);
    setProfile(p);
    let ownDonor: Donor | null = null;
    if (d) {
      const { data: phone } = await supabase.rpc("get_donor_phone", { p_donor_id: d.id });
      ownDonor = { ...d, phone: typeof phone === "string" ? phone : "" } as Donor;
    }
    setDonor(ownDonor);
    setRequests((r as BloodRequest[]) ?? []);
    let myDons: any[] = [];
    if (d) {
      const { data: dons } = await supabase
        .from("donations")
        .select("*")
        .eq("donor_id", (d as any).id)
        .order("donated_at", { ascending: false });
      myDons = dons ?? [];
    }
    setDonations(myDons);
    setLoading(false);
  }, [supabase, router]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="container-page py-12">
        <GridSkeleton count={1} />
      </div>
    );
  }

  const totalUnits = donations.reduce((s, x) => s + (x.units ?? 0), 0);

  return (
    <div className="container-page py-10">
      <header className="mb-6 rounded-2xl border border-line bg-app-hero p-4 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
            {tx("স্বাগতম,")} {profile?.full_name ?? tx("রক্তদাতা")}
          </h1>
          <p className="text-sm text-ink-2">
            {tx("আপনার ড্যাশবোর্ড থেকে প্রোফাইল, অনুরোধ ও রক্তদানের ইতিহাস দেখুন।")}
          </p>
        </div>
        <div className="flex gap-2">
          {donor && (
            <Link href="/certificate" className="btn-primary btn-sm text-sm">
              {tx("সার্টিফিকেট")}
            </Link>
          )}
          <Link href="/" className="btn-outline btn-sm text-sm">
            {tx("হোমে যান")}
          </Link>
        </div>
      </header>

      {profile?.is_active && profile?.member_no?.trim() && (
        <section className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xs font-bold text-brand">{lang === "en" ? "Digital membership card" : "ডিজিটাল সদস্য কার্ড"}</h2>
              <p className="mt-1 break-words text-lg font-bold text-ink">{profile.full_name}</p>
              <p className="text-sm text-ink-2">{tx(roleLabelBn(profile.role))}</p>
            </div>
            <strong className="rounded-xl bg-tint px-4 py-3 font-mono text-on-tint">{profile.member_no}</strong>
          </div>
        </section>
      )}
      <ActiveRequests role={profile?.role ?? null} />
      <TodayTasks role={profile?.role ?? null} />

      <QuickActions role={profile?.role ?? null} hasDonorProfile={!!donor} />

      <div className="grid gap-6 lg:grid-cols-3">
        <aside className="space-y-3">
          <div className="card p-5">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-600 text-lg font-bold text-white">
                {(profile?.full_name ?? "?").charAt(0)}
              </span>
              <div>
                <p className="font-semibold text-ink">{profile?.full_name}</p>
                <p className="text-xs text-ink-3">
                  {tx(roleLabelBn(profile?.role))}
                </p>
                {(() => {
                  const b = badgeOf(donations.length, lang);
                  return b ? (
                    <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-800 ring-1 ring-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-500/30">
                      <ServiceIcon name={b.icon} className="h-3.5 w-3.5" />
                      {tx(b.name)}
                    </span>
                  ) : null;
                })()}
              </div>
            </div>
            {donor && (
              <div className="mt-4 grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-surface-2 p-3">
                  <p className="text-xs text-ink-3">{tx("গ্রুপ")}</p>
                  <div className="mt-1 flex items-center justify-between">
                    <p className="font-semibold text-ink">{donor.blood_group}</p>
                    <BloodGroupBadge group={donor.blood_group} size="sm" />
                  </div>
                </div>
                <div className="rounded-xl bg-surface-2 p-3">
                  <p className="text-xs text-ink-3">{tx("মোট রক্তদান")}</p>
                  <p className="font-semibold text-ink">
                    {totalUnits} {tx("ইউনিট")}
                  </p>
                </div>
              </div>
            )}
          </div>
          <nav className="card overflow-hidden">
            <TabBtn active={tab === "profile"} onClick={() => setTab("profile")}>
              {tx("আমার প্রোফাইল")}
            </TabBtn>
            <TabBtn active={tab === "account"} onClick={() => setTab("account")}>
              {tx("আমার তথ্য")}
            </TabBtn>
            <TabBtn active={tab === "donations"} onClick={() => setTab("donations")}>
              {tx("আমার রক্তদান")}{" "}
              {donations.length > 0 && (
                <span className="ml-1 rounded-full bg-brand-100 dark:bg-brand-950 px-1.5 text-xs text-brand dark:text-brand-300">
                  {donations.length}
                </span>
              )}
            </TabBtn>
            <TabBtn active={tab === "requests"} onClick={() => setTab("requests")}>
              {tx("আমার অনুরোধ")}{" "}
              {requests.length > 0 && (
                <span className="ml-1 rounded-full bg-brand-100 dark:bg-brand-950 px-1.5 text-xs text-brand dark:text-brand-300">
                  {requests.length}
                </span>
              )}
            </TabBtn>
          </nav>
        </aside>

        <div className="lg:col-span-2">
          {tab === "account" && (
            <MyProfileCard
              profile={{
                full_name: profile?.full_name ?? null,
                blood_group: profile?.blood_group ?? null,
                address: profile?.address ?? null,
                upazila: profile?.upazila ?? null,
                member_no: profile?.member_no ?? null,
                role: profile?.role ?? null,
              }}
              onSaved={load}
            />
          )}
          {tab === "profile" &&
            (donor ? (
              <DonorProfile donor={donor} donations={donations} onChanged={load} />
            ) : (
              <NoDonor />
            ))}
          {tab === "donations" && <MyDonations donations={donations} hasDonor={!!donor} />}
          {tab === "requests" && <MyRequests requests={requests} onChanged={load} />}
        </div>
      </div>

      {/* সেটিংস কাজের নিচে, আলাদা করে — যাতে "আজকের কাজ" স্ক্রল না করে পাওয়া যায়। */}
      <AlertSettings role={profile?.role ?? null} />
    </div>
  );
}

function TabBtn({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`block w-full px-5 py-3 text-left text-sm font-medium ${active ? "bg-tint text-brand" : "text-ink-2 hover:bg-surface-2"}`}
    >
      {children}
    </button>
  );
}
