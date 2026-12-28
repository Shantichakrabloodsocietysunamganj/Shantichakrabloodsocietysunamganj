import type { ReactNode } from "react";

/**
 * ProgressSteps — ফর্ম/উইজার্ডের ধাপ-নির্দেশক।
 * `steps` = ধাপের লেবেল তালিকা, `current` = বর্তমান ধাপের index (0-based)।
 * সম্পন্ন ধাপে টিক, বর্তমান ধাপে `aria-current="step"`।
 * মোবাইলে সংক্ষিপ্ত (শুধু নম্বর + বর্তমান লেবেল), ডেস্কটপে সব লেবেল।
 */
export type ProgressStep = {
  label: ReactNode;
  description?: ReactNode;
};

export function ProgressSteps({
  steps,
  current,
  label,
  className = "",
}: {
  steps: ProgressStep[];
  current: number;
  /** স্ক্রিন-রিডার লেবেল — পেজ থেকে অনূদিত পাঠ দিন। */
  label?: string;
  className?: string;
}) {
  const total = steps.length;
  const safeCurrent = Math.min(Math.max(current, 0), Math.max(total - 1, 0));
  return (
    <ol aria-label={label} className={`flex items-start gap-0 ${className}`}>
      {steps.map((step, i) => {
        const done = i < safeCurrent;
        const active = i === safeCurrent;
        return (
          <li
            key={i}
            aria-current={active ? "step" : undefined}
            className={`flex min-w-0 flex-1 items-start gap-2.5 ${
              i > 0 ? "pl-2" : ""
            }`}
          >
            <span
              aria-hidden="true"
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-ui-xs font-bold transition-colors ${
                done
                  ? "bg-success-600 text-white"
                  : active
                    ? "bg-brand-600 text-white ring-4 ring-brand-600/15"
                    : "bg-surface-3 text-ink-3"
              }`}
            >
              {done ? "✓" : i + 1}
            </span>
            <span className="min-w-0 flex-1">
              <span
                className={`block truncate text-ui-sm font-semibold ${
                  active ? "text-ink" : done ? "text-ink-2" : "text-ink-3"
                }`}
              >
                {step.label}
              </span>
              {step.description && (
                <span className="mt-0.5 hidden text-ui-xs text-ink-3 sm:block">
                  {step.description}
                </span>
              )}
              {i < total - 1 && (
                <span
                  aria-hidden="true"
                  className={`mt-2 block h-0.5 rounded-full ${
                    done ? "bg-success-600/60" : "bg-line"
                  }`}
                />
              )}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export default ProgressSteps;
