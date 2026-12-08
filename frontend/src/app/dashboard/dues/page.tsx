"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  CheckCircle2,
  CircleDollarSign,
  Users,
  AlertCircle,
  AlertTriangle,
  Copy,
  Download,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import DuesCalendar, { type DuesMonth } from "@/components/dashboard/DuesCalendar";
import { isAdminRole, isFinanceRole, roleLabelBn } from "@/lib/roles";
import { num } from "@/lib/format";
import { useTr } from "@/lib/useLang";
import { usePrompt } from "@/components/ui/ConfirmDialog";
import { Pointer } from "lucide-react";
import { CircleCheck } from "lucide-react";

// =============================================================
// চাঁদা মডিউল
// • সদস্য → নিজের ১২ মাসের চাঁদা ক্যালেন্ডার ও বাৎসরিক সামারি
// • ক্যাশিয়ার/সা.সম্পাদক/সভাপতি/প্রতিষ্ঠাতা → সদস্য বেছে নিয়ে
// মাসে ক্লিক করে চাঁদা মার্ক/আনমার্ক (স্বয়ংক্রিয় আয়ের হিসাবসহ)
// =============================================================

type MemberRow = {
  id: string;
  full_name: string | null;
  member_no: string | null;
  blood_group: string | null;
  role: string | null;
  is_active: boolean;
};

type DuesRow = {
  id: string;
  member_id: string;
  year: number;
  month: number;
  amount: number;
  paid_on: string;
};

export default function DuesPage() {
  const { lang, t } = useTr();
  const askReason = usePrompt();
  const supabase = createClient();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<string>("member");
  const [year, setYear] = useState<number>(new Date().getFullYear());
  const [defaultAmount, setDefaultAmount] = useState<number>(50);
  const [monthlyRates, setMonthlyRates] = useState<Record<number, number | null>>({});
  const [rateInput, setRateInput] = useState("50");
  const [effectiveMonth, setEffectiveMonth] = useState(() => {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
  });
  const [savingRate, setSavingRate] = useState(false);

  // নিজের চাঁদা
  const [myDues, setMyDues] = useState<Record<number, DuesMonth>>({});

  // ক্যাশিয়ার/ব্যবস্থাপনা
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [allDues, setAllDues] = useState<DuesRow[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [busyMonth, setBusyMonth] = useState<number | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const finance = isFinanceRole(role);
  const now = new Date();
  const thisMonth = now.getMonth() + 1;
  const thisYear = now.getFullYear();

  const load = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }
    const [{ data: profile }, { data: settings }] = await Promise.all([
      supabase.from("profiles").select("role").eq("id", user.id).maybeSingle(),
      supabase.from("site_settings").select("monthly_dues_amount").maybeSingle(),
    ]);
    const myRole = profile?.role ?? "member";
    setRole(myRole);
    const currentAmount = Number(settings?.monthly_dues_amount ?? 50);
    setDefaultAmount(currentAmount);
    setRateInput(String(currentAmount));

    const { data: mine } = await supabase
      .from("dues_payments")
      .select("id, amount, paid_on, month")
      .eq("member_id", user.id)
      .eq("year", year)
      .is("deleted_at", null);
    const map: Record<number, DuesMonth> = {};
    for (const d of (mine ?? []) as (DuesMonth & { month: number })[]) map[d.month] = d;
    setMyDues(map);

    if (isFinanceRole(myRole)) {
      const [{ data: profs }, { data: dues }, { data: rates }] = await Promise.all([
        supabase
          .from("profiles")
          .select("id, full_name, member_no, blood_group, role, is_active")
          .neq("role", "partner_org")
          .order("full_name", { ascending: true }),
        supabase
          .from("dues_payments")
          .select("id, member_id, year, month, amount, paid_on")
          .eq("year", year)
          .is("deleted_at", null),
        supabase.rpc("get_monthly_dues_rates", { p_year: year }),
      ]);
      setMembers((profs ?? []) as MemberRow[]);
      setAllDues((dues ?? []) as DuesRow[]);
      const rateMap: Record<number, number | null> = {};
      for (const rate of (rates ?? []) as Array<{
        month: number;
        monthly_amount: number | string | null;
      }>) {
        rateMap[Number(rate.month)] =
          rate.monthly_amount === null ? null : Number(rate.monthly_amount);
      }
      setMonthlyRates(rateMap);
      const selectedRate = rateMap[thisMonth];
      if (selectedRate !== undefined && selectedRate !== null && year === thisYear) {
        setDefaultAmount(selectedRate);
        setRateInput(String(selectedRate));
      }
    } else {
      setMembers([]);
      setAllDues([]);
      setMonthlyRates({});
    }

    setLoading(false);
  }, [supabase, router, year, thisMonth, thisYear]);

  useEffect(() => {
    load();
  }, [load]);

  // সদস্য ফিল্টার
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) =>
        (m.full_name ?? "").toLowerCase().includes(q) ||
        (m.member_no ?? "").toLowerCase().includes(q),
    );
  }, [members, search]);

  // নির্বাচিত সদস্যের চাঁদা
  const memberDues = useMemo(() => {
    const map: Record<number, DuesMonth> = {};
    for (const d of allDues) if (d.member_id === selectedId) map[d.month] = d;
    return map;
  }, [allDues, selectedId]);

  const selectedMember = members.find((m) => m.id === selectedId) ?? null;

  // বকেয়া হিসাব — চলতি বছরের ক্ষেত্রে শুধু চলতি মাস পর্যন্ত; অতীত বছরের পুরোটা
  const arrears = useMemo(() => {
    const limit = year < thisYear ? 12 : year === thisYear ? thisMonth : 0;
    return members
      .filter((m) => m.is_active)
      .map((m) => {
        const paid = new Set(allDues.filter((d) => d.member_id === m.id).map((d) => d.month));
        let dueCount = 0;
        let dueAmount = 0;
        let unknownRateCount = 0;
        for (let mo = 1; mo <= limit; mo++) {
          if (!paid.has(mo)) {
            dueCount++;
            const rate = monthlyRates[mo];
            if (rate === undefined || rate === null) {
              dueAmount += defaultAmount;
              unknownRateCount++;
            } else {
              dueAmount += rate;
            }
          }
        }
        return {
          member: m,
          dueCount,
          dueAmount,
          unknownRateCount,
          paidCount: paid.size,
        };
      })
      .filter((r) => r.dueCount > 0)
      .sort((a, b) => b.dueCount - a.dueCount);
  }, [members, allDues, defaultAmount, monthlyRates, year, thisYear, thisMonth]);

  const exportArrears = () => {
    const rows = [
      ["নাম", "সদস্য নং", "পরিশোধিত মাস", "বকেয়া মাস", "বকেয়া টাকা", "অজানা হারের মাস"],
      ...arrears.map((r) => [
        r.member.full_name ?? "",
        r.member.member_no ?? "",
        String(r.paidCount),
        String(r.dueCount),
        String(r.dueAmount),
        String(r.unknownRateCount),
      ]),
    ];
    const csv =
      "\uFEFF" +
      rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `bokkeya-${year}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const copyReminder = async (
    name: string,
    dueCount: number,
    dueAmount: number,
    estimated: boolean,
  ) => {
    const estimateNote = estimated ? " (আনুমানিক; পুরোনো হার নথিভুক্ত নেই)" : "";
    const text = `প্রিয় ${name}, শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জের ${year} সালের ${dueCount} মাসের চাঁদা (মোট ৳${dueAmount.toLocaleString("bn-BD")}${estimateNote}) এখনো পরিশোধ হয়নি। অনুগ্রহ করে দ্রুত পরিশোধ করুন — ধন্যবাদ।`;
    try {
      await navigator.clipboard.writeText(text);
      setStatus(`{t("রিমাইন্ডার বার্তা কপি হয়েছে — SMS/হোয়াটসঅ্যাপে পাঠান।")}`);
    } catch {
      setStatus(t("কপি করা যায়নি — ব্রাউজার অনুমতি দেয়নি।"));
    }
  };

  // চাঁদা রেকর্ড/বাতিল (একই atomic RPC-তে লেজার sync হয়)
  const toggleMonth = async (month: number) => {
    if (!selectedId || busyMonth !== null) return;
    setBusyMonth(month);
    setStatus(null);
    const existing = memberDues[month];
    try {
      if (existing) {
        const reason = await askReason({
          title: t("চাঁদা বাতিল করবেন?"),
          description: t("লেজারে বিপরীত এন্ট্রি তৈরি হবে; কারণটি অডিটের জন্য সংরক্ষিত থাকবে।"),
          confirmLabel: t("বাতিল করুন"),
          tone: "danger",
          prompt: {
            label: t("বাতিলের কারণ"),
            placeholder: t("কমপক্ষে ৮ অক্ষর"),
            minLength: 8,
            maxLength: 500,
            multiline: true,
          },
        });
        if (!reason) return;
        const { error } = await supabase.rpc("void_dues_payment", {
          p_dues_payment_id: existing.id,
          p_reason: reason.trim(),
        });
        if (error) throw error;
        setStatus(t("চাঁদা বাতিল হয়েছে; লেজারে বিপরীত এন্ট্রি সংরক্ষিত হয়েছে।"));
      } else {
        const amount = monthlyRates[month] ?? defaultAmount;
        if (amount <= 0) {
          setStatus(t("মাসিক চাঁদার হার শূন্যের বেশি হতে হবে।"));
          return;
        }
        const { error } = await supabase.rpc("record_dues_payment", {
          p_member_id: selectedId,
          p_year: year,
          p_month: month,
          p_amount: amount,
          p_paid_on: new Date().toISOString().slice(0, 10),
          p_method: "cash",
          p_note: null,
        });
        if (error) throw error;
        setStatus(t("চাঁদা রেকর্ড হয়েছে — আয়ের হিসাবে একবার যুক্ত হয়েছে।"));
      }
      await load();
    } catch (e: any) {
      setStatus(e?.message ?? t("কাজটি করা যায়নি।"));
    } finally {
      setBusyMonth(null);
    }
  };

  const saveRate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!isAdminRole(role) || savingRate) return;
    const amount = Number(rateInput);
    if (
      !Number.isFinite(amount) ||
      amount < 0 ||
      amount > 100000 ||
      !/^\d{4}-\d{2}$/.test(effectiveMonth)
    ) {
      setStatus(t("চাঁদার হার বা কার্যকর মাস সঠিক নয়।"));
      return;
    }
    setSavingRate(true);
    setStatus(null);
    const { error } = await supabase.rpc("set_monthly_dues_amount", {
      p_amount: amount,
      p_effective_from: `${effectiveMonth}-01`,
    });
    setSavingRate(false);
    if (error) setStatus(error.message);
    else {
      setStatus(t("চাঁদার হার কার্যকর মাসসহ সংরক্ষিত হয়েছে।"));
      await load();
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="card h-24 animate-pulse" />
        <div className="card h-80 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* হেডার */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
            {t("মাসিক চাঁদা")}
          </h1>
          <p className="text-sm text-ink-2">
            {finance
              ? t(
                  "সদস্য বেছে নিয়ে মাসে ক্লিক করে চাঁদা মার্ক করুন। প্রতিটি এন্ট্রি স্বয়ংক্রিয়ভাবে আয়ের হিসাবে যুক্ত হয়।",
                )
              : t("আপনার চাঁদার হিসাব দেখুন — কোন মাসে দিয়েছেন, কোন মাসে বকেয়া।")}
          </p>
        </div>
        {finance && (
          <span className="rounded-xl bg-tint px-3 py-2 text-sm font-semibold text-brand-700">
            {t("বর্তমান মাসিক হার")}: ৳{num(defaultAmount, lang)}
          </span>
        )}
      </div>

      {finance && isAdminRole(role) && (
        <form onSubmit={saveRate} className="card flex flex-wrap items-end gap-3 p-4">
          <div>
            <label className="label">{t("নতুন মাসিক হার")}</label>
            <input
              className="input w-36"
              type="number"
              min={0}
              max={100000}
              step="0.01"
              value={rateInput}
              onChange={(event) => setRateInput(event.target.value)}
            />
          </div>
          <div>
            <label className="label">{t("কার্যকর মাস")}</label>
            <input
              className="input w-44"
              type="month"
              min={`${thisYear}-${String(thisMonth).padStart(2, "0")}`}
              value={effectiveMonth}
              onChange={(event) => setEffectiveMonth(event.target.value)}
            />
          </div>
          <button type="submit" className="btn-primary" disabled={savingRate}>
            {savingRate ? t("সংরক্ষণ হচ্ছে…") : t("হার সংরক্ষণ")}
          </button>
          <p className="w-full text-xs text-ink-3">
            {t(
              "আগের মাসের হার পরিবর্তন করা যাবে না; নথিভুক্ত নয় এমন পুরোনো হারের বকেয়া আনুমানিক দেখানো হবে।",
            )}
          </p>
        </form>
      )}

      {status && (
        <p
          className="rounded-xl bg-tint px-4 py-3 text-sm font-medium text-brand-700"
          role="status"
        >
          {status}
        </p>
      )}

      {/* ===== সদস্য: নিজের সামারি + ক্যালেন্ডার ===== */}
      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard
          icon={<CheckCircle2 className="h-5 w-5" />}
          label={t("এ বছরে দিয়েছেন")}
          value={`৳${num(
            Object.values(myDues).reduce((s, d) => s + Number(d.amount || 0), 0),
            lang,
          )}`}
          tone="success"
        />
        <SummaryCard
          icon={<CircleDollarSign className="h-5 w-5" />}
          label={t("পরিশোধিত মাস")}
          value={`${num(Object.keys(myDues).length, lang)} / ${num(12, lang)}`}
          tone="brand"
        />
        <SummaryCard
          icon={<AlertCircle className="h-5 w-5" />}
          label={t("বকেয়া মাস")}
          value={num(
            Math.max(0, (year < thisYear ? 12 : thisMonth) - Object.keys(myDues).length),
            lang,
          )}
          tone="warning"
        />
      </div>

      <DuesCalendar lang={lang} year={year} dues={myDues} onYearChange={setYear} />

      {/* ===== ক্যাশিয়ার/ব্যবস্থাপনা: সদস্যদের চাঁদা মার্কিং ===== */}
      {finance && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-brand-600" />
            <h2 className="font-display text-lg font-bold text-ink">
              {t("সদস্যদের চাঁদা মার্কিং")}
            </h2>
            <span className="rounded-full bg-tint px-2.5 py-0.5 text-xs font-semibold text-brand-700">
              {num(filtered.length, lang)} {t("জন")}
            </span>
          </div>

          <div className="grid gap-4 lg:grid-cols-[20rem_1fr]">
            {/* সদস্য তালিকা */}
            <div className="card max-h-[28rem] overflow-hidden">
              <div className="border-b border-line p-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" />
                  <input
                    className="input py-2 pl-9"
                    placeholder={t("নাম বা সদস্য নং খুঁজুন…")}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </div>
              <ul className="max-h-[22rem] overflow-y-auto">
                {filtered.map((m) => {
                  const paidCount = allDues.filter((d) => d.member_id === m.id).length;
                  return (
                    <li key={m.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedId(m.id)}
                        className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors ${
                          selectedId === m.id
                            ? "bg-tint "
                            : "hover:bg-surface-2 dark:hover:bg-surface"
                        }`}
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blood-50 text-xs font-bold text-blood-600">
                          {m.blood_group ?? "?"}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-ink">
                            {m.full_name ?? t("সদস্য")}
                          </span>
                          <span className="block text-xs text-ink-3">
                            {m.member_no ?? "—"} · {roleLabelBn(m.role)}
                          </span>
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                            paidCount >= 12
                              ? "bg-success-50 text-success-700"
                              : "bg-surface-2 text-ink-3 dark:bg-surface"
                          }`}
                        >
                          {num(paidCount, lang)}/12
                        </span>
                      </button>
                    </li>
                  );
                })}
                {filtered.length === 0 && (
                  <li className="p-6 text-center text-sm text-ink-3">{t("কেউ পাওয়া যায়নি")}</li>
                )}
              </ul>
            </div>

            {/* নির্বাচিত সদস্যের ক্যালেন্ডার */}
            {selectedMember ? (
              <div className="space-y-3">
                <div className="card flex items-center gap-3 p-4">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 font-display text-lg font-bold text-white">
                    {(selectedMember.full_name ?? "?").trim().charAt(0).toUpperCase()}
                  </span>
                  <div>
                    <p className="font-semibold text-ink">{selectedMember.full_name}</p>
                    <p className="text-xs text-ink-3">
                      {selectedMember.member_no ?? "—"} · {roleLabelBn(selectedMember.role)}
                    </p>
                  </div>
                  <span className="ml-auto text-sm text-ink-2">
                    {t("মাসে ক্লিক = মার্ক/আনমার্ক")}
                  </span>
                </div>
                <DuesCalendar
                  lang={lang}
                  year={year}
                  dues={memberDues}
                  onYearChange={setYear}
                  onToggleMonth={toggleMonth}
                  busyMonth={busyMonth}
                />
              </div>
            ) : (
              <div className="card flex h-full min-h-[16rem] flex-col items-center justify-center p-10 text-center">
                <Pointer className="mx-auto h-10 w-10 text-ink-3" aria-hidden />
                <p className="mt-3 font-medium text-ink">{t("বাম পাশ থেকে একজন সদস্য বেছে নিন")}</p>
                <p className="mt-1 text-sm text-ink-3">
                  {t("তারপর মাসে ক্লিক করে চাঁদা মার্ক করুন।")}
                </p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ===== বকেয়া তালিকা ও রিমাইন্ডার (ক্যাশিয়ার/ব্যবস্থাপনা) ===== */}
      {finance && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-blood-600" />
            <h2 className="font-display text-lg font-bold text-ink">
              {t("বকেয়া তালিকা ও রিমাইন্ডার")}
            </h2>
            <span className="rounded-full bg-blood-50 px-2.5 py-0.5 text-xs font-semibold text-blood-700">
              {num(arrears.length, lang)} {t("জন বকেয়াদার")}
            </span>
            <button onClick={exportArrears} className="btn-ghost btn-sm ml-auto text-xs">
              <Download className="h-3.5 w-3.5" />
              {t("Excel/CSV")}
            </button>
          </div>

          <div className="card divide-y divide-line dark:divide-white/10">
            {arrears.map((r) => (
              <div key={r.member.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink">
                    {r.member.full_name ?? t("সদস্য")}
                  </p>
                  <p className="text-xs text-ink-3">
                    {r.member.member_no ?? "—"} · {t("পরিশোধিত")} {num(r.paidCount, lang)}/
                    {num(year === thisYear ? thisMonth : 12, lang)} {t("মাস")}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-blood-600">৳{num(r.dueAmount, lang)}</p>
                  <p className="text-xs text-ink-3">
                    {num(r.dueCount, lang)} {t("মাসের বকেয়া")}
                  </p>
                  {r.unknownRateCount > 0 && (
                    <p className="text-xs font-medium text-amber-700">
                      {num(r.unknownRateCount, lang)} {t("মাসের পুরোনো হার অজানা — আনুমানিক")}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    copyReminder(
                      r.member.full_name ?? t("সদস্য"),
                      r.dueCount,
                      r.dueAmount,
                      r.unknownRateCount > 0,
                    )
                  }
                  className="btn-ghost btn-sm text-xs"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {t("রিমাইন্ডার কপি")}
                </button>
              </div>
            ))}
            {arrears.length === 0 && (
              <p className="p-8 text-center text-sm text-ink-3">
                <CircleCheck className="mx-auto mb-1 h-5 w-5 text-success-600" aria-hidden />
                {t("কোনো বকেয়া নেই — সবাই চাঁদা দিয়েছেন!")}
              </p>
            )}
          </div>

          <p className="text-xs text-ink-3">
            {t(
              "রিমাইন্ডার বার্তা কপি করে SMS বা হোয়াটসঅ্যাপে পাঠান। পুরোনো হার অনুপস্থিত থাকলে বকেয়ার অঙ্ক বর্তমান হার ধরে আনুমানিক দেখানো হয়।",
            )}
          </p>
        </section>
      )}
    </div>
  );
}

function SummaryCard({
  icon,
  label,
  value,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  tone: "success" | "brand" | "warning";
}) {
  const tones = {
    success: "bg-success-50 text-success-700 dark:bg-success-500/10 dark:text-success-500",
    brand: "bg-tint text-brand-700 ",
    warning: "bg-warning-50 text-warning-600 dark:bg-warning-500/10 dark:text-warning-500",
  } as const;
  return (
    <div className="card flex items-center gap-3 p-4">
      <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tones[tone]}`}>
        {icon}
      </span>
      <div>
        <p className="text-xs text-ink-3">{label}</p>
        <p className="font-display text-xl font-bold text-ink">{value}</p>
      </div>
    </div>
  );
}
