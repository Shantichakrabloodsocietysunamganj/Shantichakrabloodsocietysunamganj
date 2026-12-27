import type { ReactNode } from "react";

/**
 * Badge — ক্ষুদ্র চিহ্ন/পিল সব পেজে একই দেখতে পারেন।
 * tone: neutral · brand · blood · success · warning
 * dot=true ধরলে সামনে একটি রঙিন বিন্দু (status indicator জন্য দরকারী)।
 */
export type BadgeTone = "neutral" | "brand" | "blood" | "success" | "warning";

const TONE: Record<BadgeTone, string> = {
  neutral: "bg-surface-3 text-ink-2",
  brand: "bg-tint text-on-tint",
  blood: "bg-blood-50 text-blood-900 dark:bg-blood-950 dark:text-blood-300",
  success: "bg-success-50 text-success-900 dark:bg-success-950 dark:text-success-300",
  warning: "bg-warning-50 text-warning-900 dark:bg-warning-950 dark:text-warning-300",
};

export function Badge({
  tone = "neutral",
  dot = false,
  children,
  className = "",
}: {
  tone?: BadgeTone;
  dot?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-ui-xs font-semibold ${TONE[tone]} ${className}`}
    >
      {dot && <span className="dot bg-current" aria-hidden="true" />}
      {children}
    </span>
  );
}

export default Badge;
