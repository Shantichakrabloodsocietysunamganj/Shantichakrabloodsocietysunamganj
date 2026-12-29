import Link from "next/link";
import type { ReactNode } from "react";
import { Card } from "./Card";

/**
 * StatTile — যেকোনো জায়গায় একই দেখতে পরিসংখ্যান কার্ড।
 * ভিউ-সিস্টেমের `Card` এর উপর তৈরি — রূপ, hover, shadow সব একই।
 */
export default function StatTile({
  icon,
  label,
  value,
  hint,
  trend,
  tone = "brand",
  href,
  className = "",
}: {
  icon?: ReactNode;
  label: ReactNode;
  value: ReactNode;
  hint?: ReactNode;
  /** সংক্ষিপ্ত পরিবর্তন-সংকেত, যেমন { value: "+১২%", direction: "up" } */
  trend?: { value: ReactNode; direction: "up" | "down" | "flat"; label?: string };
  tone?: "brand" | "blood" | "success" | "warning" | "neutral";
  href?: string;
  className?: string;
}) {
  const tones: Record<string, string> = {
    brand: "bg-tint text-brand",
    blood: "bg-blood-50 dark:bg-blood-950 text-blood dark:text-blood-300",
    success: "bg-success-50 dark:bg-success-950 text-success dark:text-success-300",
    warning: "bg-warning-50 dark:bg-warning-950 text-warning dark:text-warning-300",
    neutral: "bg-surface-2 text-ink-2",
  };

  const trendTones: Record<string, string> = {
    up: "text-success bg-success-50 dark:bg-success-950",
    down: "text-blood bg-blood-50 dark:bg-blood-950",
    flat: "text-ink-3 bg-surface-2",
  };
  const trendArrow = trend?.direction === "up" ? "↑" : trend?.direction === "down" ? "↓" : "→";

  const inner = (
    <>
      <div className="flex items-center gap-2">
        {icon && (
          <span className={`flex h-8 w-8 items-center justify-center rounded-xl ${tones[tone]}`}>
            {icon}
          </span>
        )}
        <p className="text-ui-xs font-semibold text-ink-3">{label}</p>
      </div>
      <div className="mt-2 flex items-baseline gap-2">
        <p className="font-display text-title font-extrabold tracking-tight text-ink">{value}</p>
        {trend && (
          <span
            className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-ui-xs font-bold ${trendTones[trend.direction]}`}
            aria-label={trend.label ?? `${trend.value} ${trend.direction}`}
          >
            <span aria-hidden="true">{trendArrow}</span>
            {trend.value}
          </span>
        )}
      </div>
      {hint && <p className="mt-0.5 text-ui-xs text-ink-3">{hint}</p>}
    </>
  );

  if (href) {
    return (
      <Link href={href} className="block">
        <Card variant="interactive" className="p-4">
          {inner}
        </Card>
      </Link>
    );
  }
  return (
    <Card variant="default" className={`p-4 ${className}`}>
      {inner}
    </Card>
  );
}
