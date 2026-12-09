"use client";

import { CircleCheck, Info, TriangleAlert } from "lucide-react";

export type StatusKind = "ok" | "error" | "info";

/**
 * Dashboard-এর ইনলাইন অবস্থা-বার্তা।
 *
 * আগে সব সময় `bg-tint` (নীল) দেখাত — ফলে "সংরক্ষণ হয়েছে" আর
 * "সংরক্ষণ ব্যর্থ" একই রকম দেখাত। এখন ধরন অনুযায়ী রঙ + আইকন, আর
 * ব্যর্থতা স্ক্রিন-রিডারেও আলাদা করে ঘোষিত হয়।
 */
export function StatusLine({
  kind = "info",
  children,
}: {
  kind?: StatusKind;
  children: React.ReactNode;
}) {
  const styles: Record<StatusKind, string> = {
    ok: "bg-success-50 text-success-900 ring-success-200 dark:bg-success-950 dark:text-success-200 dark:ring-success-900/50",
    error: "bg-blood-50 text-blood-900 ring-blood-200 dark:bg-blood-950 dark:text-blood-200 dark:ring-blood-900/50",
    info: "bg-tint text-on-tint ring-transparent",
  };
  const Icon = kind === "error" ? TriangleAlert : kind === "ok" ? CircleCheck : Info;
  return (
    <p
      role={kind === "error" ? "alert" : "status"}
      className={`flex items-start gap-2 rounded-xl px-4 py-3 text-sm font-medium ring-1 ${styles[kind]}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <span className="min-w-0 flex-1 break-words">{children}</span>
    </p>
  );
}
