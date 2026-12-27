"use client";

// ক্যাশিয়ারের চাঁদা-মার্কিং প্যানেল — সদস্য তালিকা, সার্চ, নির্বাচিত সদস্যের
// ক্যালেন্ডার। dashboard/dues/page.tsx থেকে আলাদা করা।
import { Search, Users, Pointer, Zap } from "lucide-react";
import DuesCalendar, { type DuesMonth } from "@/components/dashboard/DuesCalendar";
import { roleLabelBn } from "@/lib/roles";
import { num } from "@/lib/format";
import type { Lang } from "@/lib/i18n";
import { PAYMENT_METHODS, methodLabel, type PaymentMethod } from "@/data/payment";
import { Card } from "@/components/ui/Card";

export type MemberRow = {
  id: string;
  full_name: string | null;
  member_no: string | null;
  blood_group: string | null;
  role: string | null;
  is_active: boolean;
};

type Props = {
  lang: Lang;
  t: (key: string) => string;
  members: MemberRow[];
  filtered: MemberRow[];
  search: string;
  onSearch: (value: string) => void;
  selectedId: string | null;
  onSelect: (id: string) => void;
  selectedMember: MemberRow | null;
  memberDues: Record<number, DuesMonth>;
  paidCountOf: (memberId: string) => number;
  year: number;
  onYearChange: (year: number) => void;
  busyMonth: number | null;
  onToggleMonth: (month: number) => void;
  /** চাঁদা কোন মাধ্যমে এল — আগে সবসময় cash ধরা হতো। */
  payMethod: PaymentMethod;
  onPayMethodChange: (method: PaymentMethod) => void;
  /** দ্রুত জমার জন্য: পরের বাকি মাস (null = কোনো বাকি নেই) ও তার হার। */
  quickMonth: number | null;
  quickAmount: number;
};

export default function DuesMarkingPanel({
  lang,
  t,
  filtered,
  search,
  onSearch,
  selectedId,
  onSelect,
  selectedMember,
  memberDues,
  paidCountOf,
  year,
  onYearChange,
  busyMonth,
  onToggleMonth,
  payMethod,
  onPayMethodChange,
  quickMonth,
  quickAmount,
}: Props) {
  return (
    <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-brand" />
            <h2 className="font-display text-lg font-bold text-ink">
              {t("সদস্যদের চাঁদা মার্কিং")}
            </h2>
            <span className="rounded-full bg-tint px-2.5 py-0.5 text-xs font-semibold text-on-tint">
              {num(filtered.length, lang)} {t("জন")}
            </span>
          </div>
          {/* চাঁদা কোন মাধ্যমে এল — মাসে চাপ দেওয়ার আগেই বেছে নেওয়া যায় */}
          <label className="flex items-center gap-2 text-xs text-ink-2">
            <span className="font-medium">{t("মাধ্যম")}</span>
            <select
              className="input w-auto py-1.5 text-xs"
              value={payMethod}
              onChange={(e) => onPayMethodChange(e.target.value as PaymentMethod)}
            >
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {methodLabel(m, lang)}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid gap-4 lg:grid-cols-[20rem_1fr]">
          {/* সদস্য তালিকা */}
          <Card className="max-h-[28rem] overflow-hidden">
            <div className="border-b border-line p-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" />
                <input
                  className="input py-2 pl-9"
                  placeholder={t("নাম বা সদস্য নং খুঁজুন…")}
                  value={search}
                  onChange={(e) => onSearch(e.target.value)}
                />
              </div>
            </div>
            <ul className="max-h-[22rem] overflow-y-auto">
              {filtered.map((m) => {
                const paidCount = paidCountOf(m.id);
                return (
                  <li key={m.id}>
                    <button
                      type="button"
                      onClick={() => onSelect(m.id)}
                      className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors ${
                        selectedId === m.id
                          ? "bg-tint "
                          : "hover:bg-surface-2 dark:hover:bg-surface"
                      }`}
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blood-50 dark:bg-blood-950 text-xs font-bold text-blood dark:text-blood-300">
                        {m.blood_group ?? "?"}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-ink">
                          {m.full_name ?? t("সদস্য")}
                        </span>
                        <span className="block text-xs text-ink-3">
                          {m.member_no ?? "—"} · {t(roleLabelBn(m.role))}
                        </span>
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                          paidCount >= 12
                            ? "bg-success-50 dark:bg-success-950 text-success dark:text-success-300"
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
          </Card>

          {/* নির্বাচিত সদস্যের ক্যালেন্ডার */}
          {selectedMember ? (
            <div className="space-y-3">
              <Card className="flex items-center gap-3 p-4">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 font-display text-lg font-bold text-white">
                  {(selectedMember.full_name ?? "?").trim().charAt(0).toUpperCase()}
                </span>
                <div>
                  <p className="font-semibold text-ink">{selectedMember.full_name}</p>
                  <p className="text-xs text-ink-3">
                    {selectedMember.member_no ?? "—"} · {t(roleLabelBn(selectedMember.role))}
                  </p>
                </div>
                <span className="ml-auto text-sm text-ink-2">
                  {t("মাসে ক্লিক = মার্ক/আনমার্ক")}
                </span>
              </Card>
              {/* দ্রুত জমা: এক ট্যাপে পরের বাকি মাসের চাঁদা নেওয়া */}
              {quickMonth !== null ? (
                <Card className="flex flex-wrap items-center gap-3 border-brand-200 bg-tint p-4">
                  <Zap className="h-5 w-5 text-brand" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-ink-2">{t("পরের বাকি মাস")}</p>
                    <p className="font-display text-base font-bold text-ink">
                      {num(quickMonth, lang)} · ৳{num(quickAmount, lang)} · {methodLabel(payMethod, lang)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleMonth(quickMonth)}
                    disabled={busyMonth !== null}
                    className="btn btn-primary min-h-[44px] px-5 disabled:opacity-60"
                  >
                    {busyMonth === quickMonth ? t("জমা হচ্ছে…") : t("জমা নিন")}
                  </button>
                </Card>
              ) : (
                <p className="card p-3 text-center text-sm text-success">
                  {t("এই সদস্যের চাঁদা হিসাবের সীমা পর্যন্ত সব পরিশোধিত।")}
                </p>
              )}
              <DuesCalendar
                lang={lang}
                year={year}
                dues={memberDues}
                onYearChange={onYearChange}
                onToggleMonth={onToggleMonth}
                busyMonth={busyMonth}
              />
            </div>
          ) : (
            <Card className="flex h-full min-h-[16rem] flex-col items-center justify-center p-10 text-center">
              <Pointer className="mx-auto h-10 w-10 text-ink-3" aria-hidden />
              <p className="mt-3 font-medium text-ink">{t("বাম পাশ থেকে একজন সদস্য বেছে নিন")}</p>
              <p className="mt-1 text-sm text-ink-3">
                {t("তারপর মাসে ক্লিক করে চাঁদা মার্ক করুন।")}
              </p>
            </Card>
          )}
        </div>
    </section>
  );
}
