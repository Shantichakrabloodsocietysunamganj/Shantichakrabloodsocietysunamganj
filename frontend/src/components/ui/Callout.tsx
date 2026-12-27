import { CircleCheck, Info, TriangleAlert, HeartPulse, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/**
 * Callout — একটি গুরুত্বপূর্ণ বার্তা সব পেজে একই রূপে।
 * tone: info (brand) · success · warning · blood · brand
 *
 * খালি বার্তা দেওয়ার দরকার নেই — আইকন + শিরোনাম + বিবরণ + অবশ্যই চাইলে action।
 */
export type CalloutTone = "info" | "success" | "warning" | "blood" | "brand";

const TONE: Record<
  CalloutTone,
  { icon: LucideIcon; cls: string; iconCls: string; bodyCls: string }
> = {
  info: {
    icon: Info,
    cls: "bg-tint text-on-tint ring-transparent",
    iconCls: "bg-brand-600 text-white",
    bodyCls: "text-on-tint/90",
  },
  brand: {
    icon: Info,
    cls: "bg-brand-50 text-brand-700 ring-brand-200 dark:bg-brand-950 dark:text-brand-300 dark:ring-brand-900/50",
    iconCls: "bg-brand-600 text-white",
    bodyCls: "text-brand-800 dark:text-brand-300",
  },
  success: {
    icon: CircleCheck,
    cls: "bg-success-50 text-success-900 ring-success-200 dark:bg-success-950 dark:text-success-200 dark:ring-success-900/50",
    iconCls: "bg-success-600 text-white",
    bodyCls: "text-success-900 dark:text-success-300",
  },
  warning: {
    icon: TriangleAlert,
    cls: "bg-warning-50 text-warning-900 ring-warning-200 dark:bg-warning-950 dark:text-warning-200 dark:ring-warning-900/50",
    iconCls: "bg-warning-600 text-white",
    bodyCls: "text-warning-900 dark:text-warning-300",
  },
  blood: {
    icon: HeartPulse,
    cls: "bg-blood-50 text-blood-900 ring-blood-200 dark:bg-blood-950 dark:text-blood-200 dark:ring-blood-900/50",
    iconCls: "bg-blood-600 text-white",
    bodyCls: "text-blood-900 dark:text-blood-300",
  },
};

export function Callout({
  tone = "info",
  title,
  children,
  action,
  className = "",
}: {
  tone?: CalloutTone;
  title?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const t = TONE[tone];
  const Icon = t.icon;
  const role = tone === "blood" || tone === "warning" ? "alert" : "status";

  return (
    <div
      role={role}
      className={`flex items-start gap-3 rounded-2xl px-4 py-3.5 ring-1 ${t.cls} ${className}`}
    >
      <span
        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${t.iconCls}`}
        aria-hidden="true"
      >
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        {title && <p className="font-display text-title-xs font-bold tracking-tight">{title}</p>}
        {children && <div className={`mt-0.5 text-ui-sm ${t.bodyCls}`}>{children}</div>}
        {action && <div className="mt-3">{action}</div>}
      </div>
    </div>
  );
}

export default Callout;
