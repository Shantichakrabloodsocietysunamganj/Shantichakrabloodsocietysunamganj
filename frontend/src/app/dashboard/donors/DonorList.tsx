"use client";

// ডোনার ব্যবস্থাপনার তালিকা — ফোন দেখানো/লুকানো, উপলব্ধতা টগল, সম্পাদনা ও মুছে
// ফেলা। dashboard/donors/page.tsx থেকে আলাদা করা, শুধু রendering।
import { Eye, EyeOff, Pencil, Trash2 } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { num } from "@/lib/format";
import { genderLabel } from "@/data/payment";
import { Card } from "@/components/ui/Card";

export type DonorRow = {
  id: string;
  full_name: string;
  blood_group: string;
  gender: string | null;
  age: number | null;
  district: string;
  upazila: string;
  area: string | null;
  last_donation_date: string | null;
  is_available: boolean;
  is_verified: boolean;
  notes: string | null;
  org_id: string | null;
  created_at: string;
};

type Props = {
  rows: DonorRow[];
  lang: Lang;
  t: (key: string) => string;
  revealed: Record<string, string>;
  busyId: string | null;
  onReveal: (id: string) => void;
  onToggleAvailable: (donor: DonorRow) => void;
  onEdit: (donor: DonorRow) => void;
  onRemove: (donor: DonorRow) => void;
};

export default function DonorList({
  rows,
  lang,
  t,
  revealed,
  busyId,
  onReveal,
  onToggleAvailable,
  onEdit,
  onRemove,
}: Props) {
  return (
      <Card className="divide-y divide-line overflow-hidden dark:divide-white/10">
        {rows.map((d) => (
          <div key={d.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blood-50 dark:bg-blood-950 font-display text-sm font-bold text-blood dark:text-blood-300">
              {d.blood_group}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">
                {d.full_name}
                {!d.is_available && (
                  <span className="ml-2 rounded-full bg-surface-2 px-2 py-0.5 text-xs font-bold text-ink-3 dark:bg-surface">
                    {t("অনুপলব্ধ")}
                  </span>
                )}
                {d.is_verified && (
                  <span className="ml-2 rounded-full bg-success-50 dark:bg-success-950 px-2 py-0.5 text-xs font-bold text-success dark:text-success-300">
                    ✓ {t("যাচাইকৃত")}
                  </span>
                )}
              </p>
              <p className="text-xs text-ink-3">
                {revealed[d.id] ? `${revealed[d.id]} · ` : `${t("ফোন গোপন")} · `}
                {d.upazila}
                {d.area ? ` · ${d.area}` : ""}
                {d.gender ? ` · ${genderLabel(d.gender, lang)}` : ""}
                {d.age ? ` · ${num(d.age, lang)}` : ""}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => onReveal(d.id)}
                disabled={busyId !== null && busyId !== d.id}
                className="inline-flex items-center gap-1 rounded-lg bg-surface-2 px-2.5 py-1.5 text-xs font-semibold text-ink-2 transition hover:bg-tint hover:text-brand dark:bg-surface"
                title={revealed[d.id] ? t("নম্বর লুকান") : t("নম্বর দেখুন (অডিট হবে)")}
              >
                {busyId === d.id ? (
                  t("লোড হচ্ছে…")
                ) : revealed[d.id] ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5" />
                    {t("লুকান")}
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" />
                    {t("ফোন")}
                  </>
                )}
              </button>
              <button
                onClick={() => onToggleAvailable(d)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  d.is_available
                    ? "bg-success-50 dark:bg-success-950 text-success dark:text-success-300 hover:bg-success-100"
                    : "bg-surface-2 text-ink-3 hover:bg-success-50 hover:text-success dark:bg-surface"
                }`}
              >
                {d.is_available ? t("উপলব্ধ") : t("অনুপলব্ধ")}
              </button>
              <button
                onClick={() => onEdit(d)}
                className="rounded-lg bg-surface-2 p-1.5 text-ink-2 transition hover:bg-tint hover:text-brand dark:bg-surface"
                title={t("সম্পাদনা")}
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => onRemove(d)}
                className="rounded-lg bg-surface-2 p-1.5 text-ink-2 transition hover:bg-blood-50 hover:text-blood dark:bg-surface"
                title={t("মুছুন")}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
        {rows.length === 0 && (
          <p className="p-10 text-center text-sm text-ink-3">{t("কোনো ডোনার পাওয়া যায়নি")}</p>
        )}
      </Card>
  );
}
