import Link from "next/link";
import type { ReactNode } from "react";
import { Card } from "./Card";

/**
 * EmptyState — খালি তালিকা / এরর / ফলাফল নেই — সব ক্ষেত্রে একই অভিজ্ঞতা।
 * ভিউ-সিস্টেমের `Card` এর উপর তৈরি।
 */
export function EmptyState({
  icon,
  title,
  description,
  action,
  tone = "neutral",
  className = "",
}: {
  icon?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  action?: {
    href?: string;
    label: string;
    onClick?: () => void;
    variant?: "primary" | "blood" | "outline";
  };
  tone?: "neutral" | "brand" | "success" | "blood";
  className?: string;
}) {
  const tones: Record<string, string> = {
    neutral: "bg-surface-2 text-ink-3",
    brand: "bg-tint text-brand",
    success: "bg-success-50 dark:bg-success-950 text-success dark:text-success-300",
    blood: "bg-blood-50 dark:bg-blood-950 text-blood dark:text-blood-300",
  };
  const btn =
    action?.variant === "blood"
      ? "btn-blood"
      : action?.variant === "outline"
        ? "btn-outline"
        : "btn-primary";

  return (
    <Card className={`px-6 py-10 text-center ${className}`}>
      {icon && (
        <div
          className={`mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl ${tones[tone]}`}
        >
          {icon}
        </div>
      )}
      <p className="font-display text-title-xs font-bold text-ink">{title}</p>
      {description && (
        <p className="mx-auto mt-1.5 max-w-md text-ui-sm text-ink-2">{description}</p>
      )}
      {action && (
        <div className="mt-5 flex justify-center">
          {action.href ? (
            <Link href={action.href} className={`${btn} min-h-11`}>
              {action.label}
            </Link>
          ) : (
            <button type="button" onClick={action.onClick} className={`${btn} min-h-11`}>
              {action.label}
            </button>
          )}
        </div>
      )}
    </Card>
  );
}
export default EmptyState;
