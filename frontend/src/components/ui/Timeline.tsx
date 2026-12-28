import type { ReactNode } from "react";

/**
 * Timeline — অনুরোধ-ট্র্যাক / স্ট্যাটাস-ইতিহাসের উল্লম্ব সময়রেখা।
 * `items`: প্রতিটি ধাপে title + ঐচ্ছিক description/time/tone।
 * tone: "done" (সবুজ) · "active" (নীল) · "pending" (ধূসর) · "blood" (লাল)।
 */
export type TimelineItem = {
  title: ReactNode;
  description?: ReactNode;
  time?: ReactNode;
  tone?: "done" | "active" | "pending" | "blood";
};

const DOTS: Record<string, string> = {
  done: "bg-success-600 ring-success-600/20",
  active: "bg-brand-600 ring-brand-600/20",
  pending: "bg-surface-3 ring-line",
  blood: "bg-blood-600 ring-blood-600/20",
};

export function Timeline({
  items,
  className = "",
}: {
  items: TimelineItem[];
  className?: string;
}) {
  return (
    <ol className={`relative space-y-5 ${className}`}>
      {items.map((item, i) => {
        const tone = item.tone ?? (i === 0 ? "active" : "pending");
        return (
          <li key={i} className="relative flex gap-3.5 pl-1">
            {i < items.length - 1 && (
              <span
                aria-hidden="true"
                className="absolute left-[11px] top-6 h-[calc(100%-4px)] w-0.5 bg-line"
              />
            )}
            <span
              aria-hidden="true"
              className={`relative z-10 mt-1 h-[22px] w-[22px] shrink-0 rounded-full ring-4 ${DOTS[tone]}`}
            />
            <div className="min-w-0 flex-1">
              <p className="text-ui-sm font-semibold text-ink">{item.title}</p>
              {item.description && (
                <p className="mt-0.5 text-ui-sm leading-relaxed text-ink-2">
                  {item.description}
                </p>
              )}
              {item.time && (
                <p className="mt-1 text-ui-xs text-ink-3">{item.time}</p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export default Timeline;
