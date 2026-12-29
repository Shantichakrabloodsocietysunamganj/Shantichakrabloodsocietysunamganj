"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  CircleDollarSign,
  AlertCircle,
  ChevronRight,
  ReceiptText,
} from "lucide-react";
import DuesCalendar, { type DuesMonth } from "@/components/dashboard/DuesCalendar";
import DuesMarkingPanel, { type MemberRow } from "./DuesMarkingPanel";
import ArrearsPanel from "./ArrearsPanel";
import { duesWindowLimit, nextUnpaidMonth, reminderText } from "@/lib/dues";
import { isAdminRole, isFinanceRole, roleHas, roleLabelBn } from "@/lib/roles";
import { num } from "@/lib/format";
import { useTr } from "@/lib/useLang";
import { dbErrorMessage } from "@/lib/dbError";
import { StatusLine, type StatusKind } from "@/components/ui/StatusLine";
import { Card, CardBody } from "@/components/ui/Card";
import { FormField } from "@/components/ui/FormField";
import { usePrompt } from "@/components/ui/ConfirmDialog";
import { PAYMENT_METHODS, methodLabel, type PaymentMethod } from "@/data/payment";
import Link from "next/link";

// =============================================================
// চাঁদা মডিউল
// • সদস্য → নিজের ১২ মাসের চাঁদা ক্যালেন্ডার ও বাৎসরিক সামারি
// • ক্যাশিয়ার/সা.সম্পাদক/সভাপতি/প্রতিষ্ঠাতা → সদস্য বেছে নিয়ে
// মাসে ক্লিক করে চাঁদা মার্ক/আনমার্ক (স্বয়ংক্রিয় আয়ের হিসাবসহ)
// =============================================================

type DuesRow = {
  id: string;
  member_id: string;
  year: number;
  month: number;
  amount: number;
  paid_on: string;
};

/** `get_dues_arrears()`-এর এক সারি — হিসাব ডেটাবেসেই হয়। */
type ApiArrear = {
  member_id: string;
  full_name: string | null;
  member_no: string | null;
  member_role: string | null;
  billing_start: string | null;
  due_count: number;
  due_amount: number | string;
  paid_count: number;
  due_months: number[] | null;
  unknown_rate_months: number[] | null;
  out_of_window_paid: number;
};

/** উপরের সারিগুলো সংখ্যায় রূপান্তরিত করে — null আর string বাদ। */
type Arrear = Omit<
  ApiArrear,
  "due_months" | "unknown_rate_months" | "due_amount" | "due_count" | "paid_count" | "out_of_window_paid"
> & {
  due_months: number[];
  unknown_rate_months: number[];
  due_amount: number;
  due_count: number;
  paid_count: number;
  out_of_window_paid: number;
};

export default function DuesPage() {
  const { lang, t } = useTr();
  const askReason = usePrompt();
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
  const [role, setRole] = useState<string>("member");
  const [selfId, setSelfId] = useState<string | null>(null);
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
  const [apiArrears, setApiArrears] = useState<Arrear[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [busyMonth, setBusyMonth] = useState<number | null>(null);
  /**
   * চাঁদা কোন মাধ্যমে এল। আগে এটি সবসময় `"cash"` পাঠানো হতো, তাই কেউ
   * bKash/Nagad-এ চাঁদা দিলেও রসিদে "নগদ" লেখা হতো — হিসাব ভুল হতো।
   */
  const [payMethod, setPayMethod] = useState<PaymentMethod>("cash");
  const [status, setStatus] = useState<{ kind: StatusKind; text: string } | null>(null);

  // চাঁদার টাকা/বকেয়া দেখানো অর্থ-পাঠ (DB: dues.manage + finance.read);
  // হার বদলানো সাইট-সেটিংসের কাজ (DB: set_monthly_dues_amount →
  // site.identity.manage)। আগে হার-ফর্ম দেখানো হতো isAdminRole-এ, যা
  // ডেটাবেসের সাথে মিলত না।
  const finance = roleHas(role, "finance.read");
  const canSetRate = roleHas(role, "site.identity.manage");
  const now = new Date();
  const thisMonth = now.getMonth() + 1;
  const thisYear = now.getFullYear();

  const load = useCallback(async () => {
    const supabase = await getClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }
    setSelfId(user.id);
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

    const { data: arrearsData, error: arrearsError } = await supabase.rpc(
      "get_dues_arrears",
      { p_year: year, p_through_month: null },
    );
    if (arrearsError) {
      setStatus({ kind: "error", text: dbErrorMessage(arrearsError, lang) });
      setApiArrears([]);
    } else {
      setApiArrears(
        ((arrearsData ?? []) as ApiArrear[]).map((r) => ({
          ...r,
          due_count: Number(r.due_count),
          due_amount: Number(r.due_amount),
          paid_count: Number(r.paid_count),
          due_months: r.due_months ?? [],
          unknown_rate_months: r.unknown_rate_months ?? [],
          out_of_window_paid: Number(r.out_of_window_paid ?? 0),
        })),
      );
    }

    if (roleHas(myRole, "finance.read")) {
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
  }, [getClient, router, year, thisMonth, thisYear, lang]);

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

  const paidCountByMember = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of allDues) map.set(d.member_id, (map.get(d.member_id) ?? 0) + 1);
    return map;
  }, [allDues]);
  const paidCountOf = useCallback(
    (memberId: string) => paidCountByMember.get(memberId) ?? 0,
    [paidCountByMember],
  );

  // =============================================================
  // বকেয়া — এখন ডেটাবেসের `get_dues_arrears()` থেকেই আসে।
  //
  // আগে এখানে জানুয়ারি থেকে গোনা হতো, সদস্য কবে যোগ দিয়েছেন তা না
  // দেখে। লাইভে সব সদস্যের যোগদান ৫ ডিসেম্বর ২০২৬, তবু প্রত্যেকের
  // নামে ১১ মাসের (৳৫৫০) ভুয়া বকেয়া দেখাত — আর "রিমাইন্ডার কপি"-তে
  // সেই ভুল অঙ্কই যেত। এখন বিলিং-শুরু = যোগদানের মাস (ডেটাবেসে)।
  // =============================================================
  const arrears = useMemo(
    () =>
      apiArrears
        .filter((r) => r.due_count > 0)
        .map((r) => ({
          member: {
            id: r.member_id,
            full_name: r.full_name,
            member_no: r.member_no,
            role: r.member_role,
            is_active: true,
          },
          dueCount: r.due_count,
          dueAmount: r.due_amount,
          unknownRateCount: r.unknown_rate_months.length,
          paidCount: r.paid_count,
          dueMonths: r.due_months,
          outOfWindowPaid: r.out_of_window_paid,
        })),
    [apiArrears],
  );

  const myArrear = apiArrears.find((r) => r.member_id === selfId) ?? null;
  const totalArrearsAmount = arrears.reduce((sum, r) => sum + r.dueAmount, 0);
  const windowLimit = duesWindowLimit(year, new Date());
  // দ্রুত জমা: নির্বাচিত সদস্যের পরের বাকি মাস ও তার হার।
  const quickMonth = selectedId
    ? nextUnpaidMonth(new Set(Object.keys(memberDues).map(Number)), windowLimit)
    : null;
  const quickAmount = quickMonth !== null ? monthlyRates[quickMonth] ?? defaultAmount : 0;

  const exportArrears = () => {
    const header = [
      "নাম",
      "সদস্য নং",
      "পদ",
      "বকেয়া মাস",
      "বকেয়া মাসগুলো",
      "বকেয়া টাকা",
      "আনুমানিক",
      "আগে-পরিশোধিত",
    ];
    const body = arrears.map((r) => [
      r.member.full_name ?? "",
      r.member.member_no ?? "",
      t(roleLabelBn(r.member.role)),
      String(r.dueCount),
      r.dueMonths.join(" "),
      String(r.dueAmount),
      r.unknownRateCount > 0 ? "হ্যাঁ" : "না",
      String(r.outOfWindowPaid),
    ]);
    const csv =
      "\uFEFF" +
      [header, ...body]
        .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
        .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `bokkeya-${year}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const copyReminder = async (row: {
    full_name: string | null;
    due_count: number;
    due_amount: number;
    unknown_rate_count: number;
    due_months: number[];
  }) => {
    const text = reminderText(
      {
        name: row.full_name || t("সদস্য"),
        year,
        dueMonths: row.due_months,
        dueAmount: row.due_amount,
        approx: row.unknown_rate_count > 0,
      },
      lang,
    );
    try {
      await navigator.clipboard.writeText(text);
      setStatus({
        kind: "ok",
        text: t("রিমাইন্ডার বার্তা কপি হয়েছে — SMS/হোয়াটসঅ্যাপে পাঠান।"),
      });
    } catch {
      setStatus({ kind: "error", text: t("কপি করা যায়নি — ব্রাউজার অনুমতি দেয়নি।") });
    }
  };

  // চাঁদা রেকর্ড/বাতিল (একই atomic RPC-তে লেজার sync হয়)
  const toggleMonth = async (month: number) => {
    if (!selectedId || busyMonth !== null) return;
    setBusyMonth(month);
    setStatus(null);
    const supabase = await getClient();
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
        setStatus({ kind: "ok", text: t("চাঁদা বাতিল হয়েছে; লেজারে বিপরীত এন্ট্রি সংরক্ষিত হয়েছে।") });
      } else {
        const amount = monthlyRates[month] ?? defaultAmount;
        if (amount <= 0) {
          setStatus({ kind: "error", text: t("মাসিক চাঁদার হার শূন্যের বেশি হতে হবে।") });
          return;
        }
        const { error } = await supabase.rpc("record_dues_payment", {
          p_member_id: selectedId,
          p_year: year,
          p_month: month,
          p_amount: amount,
          p_paid_on: new Date().toISOString().slice(0, 10),
          p_method: payMethod,
          p_note: null,
        });
        if (error) throw error;
        setStatus({ kind: "ok", text: t("চাঁদা রেকর্ড হয়েছে — আয়ের হিসাবে একবার যুক্ত হয়েছে।") });
      }
      await load();
    } catch (e: any) {
      setStatus({ kind: "error", text: dbErrorMessage(e as any, lang) });
    } finally {
      setBusyMonth(null);
    }
  };

  const saveRate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!canSetRate || savingRate) return;
    const amount = Number(rateInput);
    if (
      !Number.isFinite(amount) ||
      amount < 0 ||
      amount > 100000 ||
      !/^\d{4}-\d{2}$/.test(effectiveMonth)
    ) {
      setStatus({ kind: "error", text: t("চাঁদার হার বা কার্যকর মাস সঠিক নয়।") });
      return;
    }
    setSavingRate(true);
    setStatus(null);
    const supabase = await getClient();
    const { error } = await supabase.rpc("set_monthly_dues_amount", {
      p_amount: amount,
      p_effective_from: `${effectiveMonth}-01`,
    });
    setSavingRate(false);
    if (error) setStatus({ kind: "error", text: dbErrorMessage(error, lang) });
    else {
      setStatus({ kind: "ok", text: t("চাঁদার হার কার্যকর মাসসহ সংরক্ষিত হয়েছে।") });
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
          <span className="rounded-xl bg-tint px-3 py-2 text-sm font-semibold text-on-tint">
            {t("বর্তমান মাসিক হার")}: ৳{num(defaultAmount, lang)}
          </span>
        )}
      </div>

      {canSetRate && (
        <Card>
        <CardBody className="flex flex-wrap items-end gap-3 p-4">
        <form onSubmit={saveRate}>
          <FormField label={t("নতুন মাসিক হার")} htmlFor="dues-366">
            <input
              id="dues-366"
              className="input w-36"
              type="number"
              min={0}
              max={100000}
              step="0.01"
              value={rateInput}
              onChange={(event) => setRateInput(event.target.value)}
            />
          </FormField>
          <FormField label={t("কার্যকর মাস")} htmlFor="dues-378">
            <input
              id="dues-378"
              className="input w-44"
              type="month"
              min={`${thisYear}-${String(thisMonth).padStart(2, "0")}`}
              value={effectiveMonth}
              onChange={(event) => setEffectiveMonth(event.target.value)}
            />
          </FormField>
          <button type="submit" className="btn-primary" disabled={savingRate}>
            {savingRate ? t("সংরক্ষণ হচ্ছে…") : t("হার সংরক্ষণ")}
          </button>
          <p className="w-full text-xs text-ink-3">
            {t(
              "আগের মাসের হার পরিবর্তন করা যাবে না; নথিভুক্ত নয় এমন পুরোনো হারের বকেয়া আনুমানিক দেখানো হবে।",
            )}
          </p>
        </form>
        </CardBody>
        </Card>
      )}

      {/* রসিদ — সবার জন্য (সদস্য নিজের, পদাধিকারী সবার) */}
      <Link
        href="/dashboard/dues/receipts"
        className="flex items-center gap-3 p-3.5 transition-colors hover:border-brand-300"
      >
        <Card variant="interactive" className="flex w-full items-center gap-3 p-3.5">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-tint text-brand">
          <ReceiptText className="h-5 w-5" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-ink">{t("চাঁদার রসিদ")}</span>
          <span className="block text-xs text-ink-3">
            {t("Receipt records shown here may be incomplete; confirm payment and voucher details with an authorized finance officer.")}
          </span>
        </span>
        <ChevronRight className="h-4 w-4 shrink-0 text-ink-3" aria-hidden />
        </Card>
      </Link>

      {status && <StatusLine kind={status.kind}>{status.text}</StatusLine>}

      {/* ===== সদস্য: নিজের সামারি + ক্যালেন্ডার ===== */}
      {/* সংখ্যাগুলো ডেটাবেসের বকেয়া-হিসাব থেকেই আসে — যোগদানের আগের
          মাসগুলো আর বকেয়া হিসেবে গোনা হয় না। */}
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
          value={`${num(myArrear?.paid_count ?? Object.keys(myDues).length, lang)} / ${num(
            (myArrear?.paid_count ?? 0) + (myArrear?.due_count ?? 0) || windowLimit,
            lang,
          )}`}
          tone="brand"
        />
        <SummaryCard
          icon={<AlertCircle className="h-5 w-5" />}
          label={t("বকেয়া")}
          value={`৳${num(myArrear?.due_amount ?? 0, lang)}`}
          hint={
            (myArrear?.due_count ?? 0) > 0
              ? `${num(myArrear?.due_count ?? 0, lang)} ${t("মাসের বকেয়া")}`
              : t("কোনো বকেয়া নেই")
          }
          tone={(myArrear?.due_count ?? 0) > 0 ? "warning" : "success"}
        />
      </div>

      {myArrear && myArrear.out_of_window_paid > 0 && (
        <p className="rounded-xl border border-warning-200 bg-warning-50 px-4 py-3 text-sm text-warning dark:border-warning-500/30 dark:bg-warning-500/10 dark:text-warning-300">
          {t(
            "আপনার যোগদানের আগের মাসের চাঁদা জমা পড়েছে — হিসাব সমন্বয়ের জন্য ক্যাশিয়ারের সঙ্গে যোগাযোগ করুন।",
          )}
        </p>
      )}

      <DuesCalendar lang={lang} year={year} dues={myDues} onYearChange={setYear} />

      {/* ===== ক্যাশিয়ার/ব্যবস্থাপনা: সদস্যদের চাঁদা মার্কিং ===== */}
      {finance && (
        <DuesMarkingPanel
          lang={lang}
          t={t}
          members={members}
          filtered={filtered}
          search={search}
          onSearch={setSearch}
          selectedId={selectedId}
          onSelect={setSelectedId}
          selectedMember={selectedMember}
          memberDues={memberDues}
          paidCountOf={paidCountOf}
          year={year}
          onYearChange={setYear}
          busyMonth={busyMonth}
          onToggleMonth={toggleMonth}
          payMethod={payMethod}
          onPayMethodChange={setPayMethod}
          quickMonth={quickMonth}
          quickAmount={quickAmount}
        />
      )}

      {/* ===== বকেয়া তালিকা ও রিমাইন্ডার (ক্যাশিয়ার/ব্যবস্থাপনা) ===== */}
      {finance && (
        <ArrearsPanel
          lang={lang}
          t={t}
          rows={arrears}
          throughMonth={year === thisYear ? thisMonth : 12}
          totalAmount={totalArrearsAmount}
          onExport={exportArrears}
          onCopyReminder={copyReminder}
        />
      )}
    </div>
  );
}

function SummaryCard({
  icon,
  label,
  value,
  hint,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint?: string;
  tone: "success" | "brand" | "warning";
}) {
  const tones = {
    success: "bg-success-50 text-success-700 dark:bg-success-500/10 dark:text-success-500",
    brand: "bg-tint text-brand ",
    warning: "bg-warning-50 text-warning-600 dark:bg-warning-500/10 dark:text-warning-500",
  } as const;
  return (
    <Card className="flex items-center gap-3 p-4">
      <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tones[tone]}`}>
        {icon}
      </span>
      <div>
        <p className="text-xs text-ink-3">{label}</p>
        <p className="font-display text-xl font-bold text-ink">{value}</p>
        {hint && <p className="text-xs text-ink-3">{hint}</p>}
      </div>
    </Card>
  );
}
