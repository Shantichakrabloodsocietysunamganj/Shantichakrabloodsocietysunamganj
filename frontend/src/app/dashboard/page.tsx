"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import ServiceIcon from "@/components/ui/ServiceIcon";
import BloodGroupBadge from "@/components/BloodGroupBadge";
import StatusBadge from "@/components/StatusBadge";
import { GridSkeleton } from "@/components/ui/Skeleton";
import { upazilasOf } from "@/data/constants";
import { bnDate, fmtDate, num } from "@/lib/format";
import type { Donor, BloodRequest } from "@/lib/types";
import { useTr } from "@/lib/useLang";
import type { Lang } from "@/lib/i18n";
import { isValidBdPhone, toBdE164 } from "@/lib/phone";
import { Droplet, Heart } from "lucide-react";

// রক্তদানের সংখ্যা অনুযায়ী ব্যাজ
/**
 * Donation milestone badge. Icons are lucide names rendered by
 * <ServiceIcon />; the tier is also carried by the ring colour so it reads
 * without relying on a picture (medal emoji differed per OS and looked
 * childish next to the rest of the dashboard).
 */
function badgeOf(
  count: number,
  lang: Lang = "bn",
): { icon: string; name: string; next: string | null } | null {
  if (count >= 10)
    return { icon: "Gem", name: "জীবনরক্ষা যোদ্ধা", next: null };
  if (count >= 6)
    return {
      icon: "Medal",
      name: "প্রবীণ রক্তযোদ্ধা",
      next: `পরবর্তী ব্যাজে আর ${num(10 - count, lang)} বার`,
    };
  if (count >= 3)
    return {
      icon: "Award",
      name: "নিয়মিত রক্তযোদ্ধা",
      next: `পরবর্তী ব্যাজে আর ${num(6 - count, lang)} বার`,
    };
  if (count >= 1)
    return {
      icon: "Star",
      name: "নব্য রক্তযোদ্ধা",
      next: `পরবর্তী ব্যাজে আর ${num(3 - count, lang)} বার`,
    };
  return null;
}

export default function DashboardPage() {
  const { t: tx, lang } = useTr();
  const supabase = createClient();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);
  const [donor, setDonor] = useState<Donor | null>(null);
  const [requests, setRequests] = useState<BloodRequest[]>([]);
  const [donations, setDonations] = useState<any[]>([]);
  const [tab, setTab] = useState<"profile" | "requests" | "donations">("profile");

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
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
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
                  {profile?.role === "admin" ? tx("অ্যাডমিন") : tx("রক্তদাতা")}
                </p>
                {(() => {
                  const b = badgeOf(donations.length, lang);
                  return b ? (
                    <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-700 ring-1 ring-amber-200">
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
            <TabBtn active={tab === "donations"} onClick={() => setTab("donations")}>
              {tx("আমার রক্তদান")}{" "}
              {donations.length > 0 && (
                <span className="ml-1 rounded-full bg-brand-100 px-1.5 text-xs text-brand-700">
                  {donations.length}
                </span>
              )}
            </TabBtn>
            <TabBtn active={tab === "requests"} onClick={() => setTab("requests")}>
              {tx("আমার অনুরোধ")}{" "}
              {requests.length > 0 && (
                <span className="ml-1 rounded-full bg-brand-100 px-1.5 text-xs text-brand-700">
                  {requests.length}
                </span>
              )}
            </TabBtn>
          </nav>
        </aside>

        <div className="lg:col-span-2">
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
      className={`block w-full px-5 py-3 text-left text-sm font-medium ${active ? "bg-tint text-brand-700" : "text-ink-2 hover:bg-surface-2"}`}
    >
      {children}
    </button>
  );
}

function NoDonor() {
  const { t: tx } = useTr();
  return (
    <div className="card p-10 text-center">
      <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-tint text-blood-600">
        <Droplet className="h-6 w-6" aria-hidden />
      </div>
      <p className="font-medium text-ink">{tx("আপনি এখনো রক্তদাতা হিসেবে নিবন্ধন করেননি")}</p>
      <p className="mt-1 text-sm text-ink-2">
        {tx("রক্তদাতা হিসেবে নিবন্ধন করে একটি জীবন বাঁচানোর অংশীদার হোন।")}
      </p>
      <Link href="/become-donor" className="btn-primary mt-5">
        {tx("রক্তদাতা হিসেবে নিবন্ধন করুন")}
      </Link>
    </div>
  );
}

function NextDonationCard({ donor, donations }: { donor: Donor; donations: any[] }) {
  const { t: tx, lang } = useTr();
  // সর্বশেষ রক্তদান: ম্যানুয়াল তারিখ বা রেকর্ডকৃত donation — যেটা নতুন
  const dates: number[] = [];
  if (donor.last_donation_date) {
    const t = new Date(`${donor.last_donation_date}T00:00:00`).getTime();
    if (!isNaN(t)) dates.push(t);
  }
  for (const d of donations) {
    const t = new Date(d.donated_at).getTime();
    if (!isNaN(t)) dates.push(t);
  }

  const interval = donor.gender === "নারী" ? 120 : 90; // পুরুষ ৩ মাস, নারী ৪ মাস
  const DAY = 24 * 60 * 60 * 1000;

  if (dates.length === 0) {
    return (
      <div className="card border-l-4 border-l-success-500 p-5">
        <p className="font-semibold text-ink">{tx("আপনি রক্তদানের জন্য প্রস্তুত")}</p>
        <p className="mt-1 text-sm leading-relaxed text-ink-2">
          {tx(
            "এখনো কোনো পূর্বের রক্তদানের তারিখ নেই। রক্তদানের পর তারিখটি নিচের ফর্মে যুক্ত করুন — তাহলে এখানে পরবর্তী দিনের কাউন্টডাউন দেখাবে।",
          )}
        </p>
        <Link
          href="/eligibility"
          className="mt-3 inline-block text-sm font-semibold text-brand-600 hover:underline"
        >
          {tx("যোগ্যতা যাচাই করুন →")}
        </Link>
      </div>
    );
  }

  const last = Math.max(...dates);
  const today = new Date(new Date().toDateString()).getTime();
  const next = last + interval * DAY;
  const daysLeft = Math.ceil((next - today) / DAY);
  const elapsed = Math.floor((today - last) / DAY);
  const pct = Math.min(100, Math.round((elapsed / interval) * 100));

  if (daysLeft <= 0) {
    return (
      <div className="card border-l-4 border-l-success-500 p-5">
        <p className="font-semibold text-ink">{tx("আপনি আবার রক্ত দিতে প্রস্তুত!")}</p>
        <p className="mt-1 text-sm leading-relaxed text-ink-2">
          {tx("সর্বশেষ রক্তদান (")}
          {bnDate(new Date(last), lang)}
          {tx(")-এর নিরাপদ ব্যবধান (")}
          {tx(genderName(donor.gender))} {num(interval, lang)} {tx("দিন) পূর্ণ হয়েছে।")}
        </p>
        <Link href="/requests" className="btn-primary btn-sm mt-4 text-sm">
          {tx("জরুরি অনুরোধ দেখুন →")}
        </Link>
      </div>
    );
  }

  return (
    <div className="card border-l-4 border-l-amber-400 p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="font-semibold text-ink">{tx("⏳ পরবর্তী রক্তদানের কাউন্টডাউন")}</p>
        <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700 ring-1 ring-amber-200">
          {num(daysLeft, lang)} {tx("দিন বাকি")}
        </span>
      </div>
      <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-surface-2 dark:bg-surface">
        <div
          className="h-full rounded-full bg-gradient-to-r from-brand-500 to-success-500 transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="mt-2.5 text-sm leading-relaxed text-ink-2">
        {tx("সর্বশেষ রক্তদান:")}{" "}
        <span className="font-semibold text-ink">{bnDate(new Date(last), lang)}</span>{" "}
        {tx("• আবার দিতে পারবেন:")}{" "}
        <span className="font-semibold text-brand-700">{bnDate(new Date(next), lang)}</span>
      </p>
      <p className="mt-1 text-xs text-ink-3">
        {tx(genderName(donor.gender))}
        {tx("দের জন্য নিরাপদ ব্যবধান")} {num(interval, lang)} {tx("দিন (")}
        {donor.gender === "নারী" ? tx("৪") : tx("৩")} {tx("মাস) ধরা হয়েছে।")}
      </p>
    </div>
  );
}

function genderName(g: string | null): string {
  return g === "নারী" ? "নারী" : "পুরুষ";
}

function DonorProfile({
  donor,
  donations,
  onChanged,
}: {
  donor: Donor;
  donations: any[];
  onChanged: () => void;
}) {
  const { t: tx } = useTr();
  const supabase = createClient();
  const [saving, setSaving] = useState(false);
  const [available, setAvailable] = useState(donor.is_available);
  const [form, setForm] = useState({
    upazila: donor.upazila,
    area: donor.area ?? "",
    last_donation_date: donor.last_donation_date ?? "",
  });
  const [phoneInput, setPhoneInput] = useState(donor.phone ?? "");
  const [phoneOtp, setPhoneOtp] = useState("");
  const [pendingPhone, setPendingPhone] = useState<string | null>(null);
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [phoneBusy, setPhoneBusy] = useState(false);
  const [phoneStatus, setPhoneStatus] = useState<string | null>(null);
  const [publicVisible, setPublicVisible] = useState(Boolean(donor.public_visible));
  const [consentBusy, setConsentBusy] = useState(false);
  const [consentStatus, setConsentStatus] = useState<string | null>(null);
  const [profileStatus, setProfileStatus] = useState<string | null>(null);

  const toggleAvailable = async () => {
    const next = !available;
    setAvailable(next);
    const { error } = await supabase
      .from("donors")
      .update({ is_available: next })
      .eq("id", donor.id);
    if (error) setAvailable(!next);
    else onChanged();
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setProfileStatus(null);
    const { error } = await supabase
      .from("donors")
      .update({
        upazila: form.upazila,
        area: form.area,
        last_donation_date: form.last_donation_date || null,
      })
      .eq("id", donor.id);
    setSaving(false);
    setProfileStatus(error ? tx("প্রোফাইল সংরক্ষণ করা যায়নি।") : tx("প্রোফাইল সংরক্ষিত হয়েছে।"));
    if (!error) onChanged();
  };

  const requestPhoneOtp = async () => {
    if (phoneBusy) return;
    const phoneE164 = toBdE164(phoneInput);
    if (!phoneE164 || !isValidBdPhone(phoneInput)) {
      setPhoneStatus(tx("সঠিক বাংলাদেশি মোবাইল নম্বর দিন।"));
      return;
    }
    if (phoneE164 === toBdE164(donor.phone)) {
      setPhoneStatus(tx("এটি আপনার বর্তমান নম্বর।"));
      return;
    }
    setPhoneBusy(true);
    setPhoneStatus(null);
    const { error } = await supabase.auth.updateUser({ phone: phoneE164 });
    setPhoneBusy(false);
    if (error) {
      setPhoneStatus(tx("যাচাইকরণ কোড পাঠানো যায়নি। পরে আবার চেষ্টা করুন।"));
      return;
    }
    setPendingPhone(phoneE164);
    setPhoneVerified(false);
    setPhoneOtp("");
    setPhoneStatus(tx("নতুন নম্বরে পাঠানো OTP কোডটি লিখুন।"));
  };

  const saveVerifiedPhone = async () => {
    if (!pendingPhone || phoneBusy) return;
    setPhoneBusy(true);
    const { error } = await supabase.rpc("update_my_profile_phone", { p_phone: pendingPhone });
    setPhoneBusy(false);
    if (error) {
      setPhoneStatus(
        tx("নম্বর যাচাই হয়েছে, কিন্তু প্রোফাইলে সংরক্ষণ হয়নি। আবার সংরক্ষণ চেষ্টা করুন।"),
      );
      return;
    }
    setPhoneInput(pendingPhone);
    setPendingPhone(null);
    setPhoneVerified(false);
    setPhoneOtp("");
    setPhoneStatus(tx("যাচাইকৃত ফোন নম্বর সংরক্ষিত হয়েছে।"));
    onChanged();
  };

  const verifyPhoneOtp = async () => {
    if (!pendingPhone || !phoneOtp.trim() || phoneBusy) return;
    setPhoneBusy(true);
    setPhoneStatus(null);
    const { error } = await supabase.auth.verifyOtp({
      phone: pendingPhone,
      token: phoneOtp.trim(),
      type: "phone_change",
    });
    setPhoneBusy(false);
    if (error) {
      setPhoneStatus(tx("OTP কোডটি সঠিক নয় বা মেয়াদ শেষ হয়েছে।"));
      return;
    }
    setPhoneVerified(true);
    await saveVerifiedPhone();
  };

  const changePublicConsent = async (next: boolean) => {
    if (consentBusy) return;
    setConsentBusy(true);
    setConsentStatus(null);
    const { error } = await supabase.rpc("set_donor_public_consent", {
      p_donor_id: donor.id,
      p_public_visible: next,
    });
    setConsentBusy(false);
    if (error) {
      setConsentStatus(tx("প্রকাশ্য তালিকার সম্মতি পরিবর্তন করা যায়নি।"));
      return;
    }
    setPublicVisible(next);
    setConsentStatus(
      next
        ? tx("আপনার নাম প্রকাশ্য তালিকায় দেখানোর সম্মতি সংরক্ষিত হয়েছে।")
        : tx("আপনার নাম প্রকাশ্য তালিকা থেকে সরানো হয়েছে।"),
    );
    onChanged();
  };

  return (
    <div className="space-y-6">
      <NextDonationCard donor={donor} donations={donations} />
      <div className="card p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-ink">{tx("রক্তদানের প্রস্তুততা")}</h2>
          <button
            onClick={toggleAvailable}
            className={`relative h-7 w-12 rounded-full transition ${available ? "bg-success-500" : "bg-zinc-300"}`}
          >
            <span
              className={`absolute top-1 h-5 w-5 rounded-full bg-surface transition-all ${available ? "left-6" : "left-1"}`}
            />
          </button>
        </div>
        <p className="mt-2 text-sm text-ink-2">
          {available
            ? tx("আপনি বর্তমানে রক্তদানে প্রস্তুত। দাতা তালিকায় প্রাধান্য পাবেন।")
            : tx("⚪ আপনি এই মুহূর্তে অনুপস্থিত।")}
        </p>
      </div>

      <form onSubmit={save} className="card p-6">
        <h2 className="mb-4 font-semibold text-ink">{tx("প্রোফাইল সম্পাদনা")}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">
              {tx("উপজেলা (")}
              {donor.district})
            </label>
            <select
              className="input"
              value={form.upazila}
              onChange={(e) => setForm({ ...form, upazila: e.target.value })}
            >
              {upazilasOf(donor.district).map((u) => (
                <option key={u} value={u}>
                  {tx(u)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">{tx("এলাকা")}</label>
            <input
              className="input"
              value={form.area}
              onChange={(e) => setForm({ ...form, area: e.target.value })}
            />
          </div>
          <div>
            <label className="label">{tx("সর্বশেষ রক্তদান")}</label>
            <input
              type="date"
              className="input"
              value={form.last_donation_date}
              onChange={(e) => setForm({ ...form, last_donation_date: e.target.value })}
            />
          </div>
        </div>
        <label className="mt-5 flex items-start gap-3 rounded-xl border border-line p-3 text-sm text-ink-2">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4"
            checked={publicVisible}
            disabled={consentBusy}
            onChange={(e) => changePublicConsent(e.target.checked)}
          />
          <span>
            {tx(
              "সম্মতিসাপেক্ষে প্রকাশ্য তালিকায় শুধু আমার নাম, রক্তের গ্রুপ, জেলা ও উপজেলা দেখান। ফোন নম্বর বা অন্য তথ্য প্রকাশ করা হবে না।",
            )}
          </span>
        </label>
        {consentStatus && (
          <p className="mt-2 text-xs text-ink-2" role="status">
            {consentStatus}
          </p>
        )}
        <button disabled={saving} className="btn-primary mt-5">
          {saving ? tx("সংরক্ষণ হচ্ছে…") : tx("সংরক্ষণ করুন")}
        </button>
        {profileStatus && (
          <p className="mt-3 text-sm text-ink-2" role="status">
            {profileStatus}
          </p>
        )}
      </form>

      <section className="card space-y-4 p-6">
        <div>
          <h2 className="font-semibold text-ink">{tx("যাচাইকৃত ফোন নম্বর")}</h2>
          <p className="mt-1 text-sm text-ink-2">
            {tx("ফোন পরিবর্তনের আগে নতুন নম্বরে OTP যাচাই করতে হবে।")}
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            className="input"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={phoneInput}
            disabled={phoneBusy || Boolean(pendingPhone)}
            onChange={(e) => setPhoneInput(e.target.value)}
            aria-label={tx("ফোন নম্বর")}
          />
          <button
            type="button"
            className="btn-outline shrink-0"
            disabled={phoneBusy || Boolean(pendingPhone)}
            onClick={requestPhoneOtp}
          >
            {phoneBusy ? tx("অপেক্ষা করুন…") : tx("OTP পাঠান")}
          </button>
        </div>
        {pendingPhone && (
          <div className="space-y-3 rounded-xl bg-surface-2 p-4">
            <p className="text-sm text-ink-2">
              {tx("OTP পাঠানো হয়েছে")}: {pendingPhone}
            </p>
            {!phoneVerified && (
              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  className="input"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={phoneOtp}
                  onChange={(e) => setPhoneOtp(e.target.value)}
                  placeholder={tx("OTP কোড")}
                />
                <button
                  type="button"
                  className="btn-primary shrink-0"
                  disabled={phoneBusy || !phoneOtp.trim()}
                  onClick={verifyPhoneOtp}
                >
                  {phoneBusy ? tx("যাচাই হচ্ছে…") : tx("OTP যাচাই করুন")}
                </button>
              </div>
            )}
            {phoneVerified && (
              <button
                type="button"
                className="btn-primary"
                disabled={phoneBusy}
                onClick={saveVerifiedPhone}
              >
                {phoneBusy ? tx("সংরক্ষণ হচ্ছে…") : tx("যাচাইকৃত নম্বর সংরক্ষণ")}
              </button>
            )}
          </div>
        )}
        {phoneStatus && (
          <p className="text-sm text-ink-2" role="status">
            {phoneStatus}
          </p>
        )}
      </section>
    </div>
  );
}

function MyDonations({ donations, hasDonor }: { donations: any[]; hasDonor: boolean }) {
  const { t: tx, lang } = useTr();
  if (!hasDonor) return <NoDonor />;
  if (donations.length === 0)
    return (
      <div className="card p-10 text-center text-ink-2">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blood-50 text-blood-600">
          <Droplet className="h-6 w-6" strokeWidth={1.7} aria-hidden="true" />
        </span>
        <p className="mt-2 font-medium text-ink">{tx("এখনো আপনার কোনো রক্তদানের রেকর্ড নেই")}</p>
        <p className="mt-1 text-sm">
          {tx("রক্তদানের পর অ্যাডমিন এটি রেকর্ড করলে এখানে দেখা যাবে।")}
        </p>
      </div>
    );
  const total = donations.reduce((s, x) => s + (x.units ?? 0), 0);
  return (
    <div>
      <div className="mb-4 card flex items-center justify-between p-5">
        <div>
          <p className="text-xs text-ink-3">{tx("মোট রক্তদান")}</p>
          <p className="text-2xl font-bold text-brand-600">
            {total} {tx("ইউনিট")}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-ink-3">{tx("মোট বার")}</p>
          <p className="text-2xl font-bold text-ink">{donations.length}</p>
        </div>
      </div>
      <div className="space-y-3">
        {donations.map((d) => (
          <div key={d.id} className="card flex items-center justify-between p-4">
            <div>
              <p className="font-medium text-ink">
                {d.units} {tx("ইউনিট রক্তদান")}
              </p>
              <p className="text-xs text-ink-3">
                {fmtDate(d.donated_at, lang)}
                {d.note && ` • ${d.note}`}
              </p>
            </div>
            <Heart className="h-5 w-5 text-blood-600" aria-hidden />
          </div>
        ))}
      </div>
    </div>
  );
}

function MyRequests({ requests, onChanged }: { requests: BloodRequest[]; onChanged: () => void }) {
  const { t: tx } = useTr();
  const supabase = createClient();
  const cancel = async (id: string) => {
    await supabase.from("blood_requests").update({ status: "cancelled" }).eq("id", id);
    onChanged();
  };
  if (requests.length === 0)
    return (
      <div className="card p-10 text-center text-ink-2">
        {tx("আপনার কোনো রক্তের অনুরোধ নেই।")}{" "}
        <Link href="/request-blood" className="font-semibold text-brand-600">
          {tx("অনুরোধ করুন →")}
        </Link>
      </div>
    );
  return (
    <div className="space-y-3">
      {requests.map((r) => (
        <div key={r.id} className="card p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-semibold text-ink">
                {r.patient_name} • {r.blood_group}
              </p>
              <p className="text-sm text-ink-2">
                {r.hospital}, {r.upazila} • {r.units_needed} {tx("ইউনিট")}
              </p>
            </div>
            <StatusBadge status={(r as any).status ?? "pending"} />
          </div>
          {["pending", "approved"].includes((r as any).status ?? "pending") && (
            <button
              onClick={() => cancel(r.id)}
              className="btn-ghost btn-sm mt-3 text-xs text-blood-600"
            >
              {tx("✕ বাতিল করুন")}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
