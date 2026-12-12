"use client";

import { useTr } from "@/lib/useLang";

const MAP: Record<string, { label: string; cls: string }> = {
  // `pending` is kept only for older rows; requests no longer wait for approval.
  pending: { label: "সক্রিয় হিসেবে চিহ্নিত", cls: "bg-tint text-brand" },
  approved: { label: "সক্রিয় হিসেবে চিহ্নিত", cls: "bg-tint text-brand" },
  completed: { label: "সম্পন্ন হিসেবে চিহ্নিত", cls: "bg-success-50 dark:bg-success-950 text-success dark:text-success-300" },
  cancelled: { label: "বাতিল", cls: "bg-surface-3 text-ink-2" },
  open: { label: "চলমান", cls: "bg-tint text-brand" },
  active: { label: "সক্রিয়", cls: "bg-success-50 dark:bg-success-950 text-success dark:text-success-300" },
  inactive: { label: "নিষ্ক্রিয়", cls: "bg-surface-3 text-ink-2" },
  upcoming: { label: "আসন্ন", cls: "bg-tint text-brand" },
};

export default function StatusBadge({ status }: { status: string }) {
  const { t } = useTr();
  const s = MAP[status] ?? MAP.pending;
  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${s.cls}`}>{t(s.label)}</span>
  );
}
