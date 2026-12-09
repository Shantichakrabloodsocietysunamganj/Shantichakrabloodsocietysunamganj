import Link from "next/link";
import type { ReactNode } from "react";

/**
 * StatTile — যেকোনো জায়গায় একই দেখতে পরিসংখ্যান কার্ড।
 * আগে homepage/admin/impact/dashboard-এ আলাদা আলাদা markup ছিল।
 */
export default function StatTile({
  icon,
  label,
  value,
  hint,
  tone = "brand",
  href,
  className = "",
}: {
  icon?: ReactNode;
  label: ReactNode;
  value: ReactNode;
  hint?: ReactNode;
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
      <p className="mt-2 font-display text-title font-extrabold tracking-tight text-ink">{value}</p>
      {hint && <p className="mt-0.5 text-ui-xs text-ink-3">{hint}</p>}
    </>
  );

  const cls = `block rounded-2xl border border-line bg-surface p-4 shadow-xs ${
    href
      ? "transition-all duration-200 hover:border-line-strong hover:shadow-card active:scale-[0.995]"
      : ""
  } ${className}`;

  if (href) {
    return (
      <Link href={href} className={cls}>
        {inner}
      </Link>
    );
  }
  return <div className={cls}>{inner}</div>;
}
