import type { ReactNode } from "react";

/**
 * FilterBar — মোবাইলে হরাইজন্টাল স্ক্রল, ডেস্কটপে wrap।
 * তালিকা পেজগুলোতে "প্রথমে ফিল্টার, তারপর ফলাফল" — app-এর মতো।
 */
export default function FilterBar({
  children,
  label,
  trailing,
  className = "",
}: {
  children: ReactNode;
  label?: string;
  trailing?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl border border-line bg-surface p-2.5 shadow-xs ${className}`}
      role="group"
      aria-label={label}
    >
      <div className="flex items-center gap-2">
        <div className="scroll-x -mx-0.5 flex flex-1 items-center gap-2 px-0.5">{children}</div>
        {trailing && <div className="shrink-0">{trailing}</div>}
      </div>
    </div>
  );
}

export function FilterChip({
  active,
  children,
  onClick,
  count,
  ariaLabel,
}: {
  active?: boolean;
  children: ReactNode;
  onClick?: () => void;
  count?: number;
  ariaLabel?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={ariaLabel}
      className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-ui-sm font-semibold transition-colors ${
        active
          ? "border-brand-600 bg-brand-600 text-white"
          : "border-line bg-surface text-ink-2 hover:border-line-strong hover:bg-surface-2 hover:text-ink"
      }`}
    >
      {children}
      {typeof count === "number" && (
        <span
          className={`rounded-full px-1.5 text-[10px] font-bold leading-4 ${
            active ? "bg-surface" : "bg-surface-3 text-ink-2"
          }`}
        >
          {count}
        </span>
      )}
    </button>
  );
}
