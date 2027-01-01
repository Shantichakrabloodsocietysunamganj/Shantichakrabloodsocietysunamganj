import {
  REQUEST_STAGES,
  deriveRequestStage,
  timelineEventLabel,
  type RequestTimelineEvent,
} from "@/lib/community";
import { fmtDate } from "@/lib/format";
import type { Lang } from "@/lib/i18n";

/**
 * Live-tracking stage stepper (phase22): submitted → verified →
 * donors notified → donor responded → arranged → completed.
 * Pure presentation — `events` comes from get_blood_request_timeline
 * (phone-free). Cancelled/expired render as a terminal marker.
 */
export default function RequestStageTracker({
  status,
  events,
  lang,
}: {
  status: string;
  events: RequestTimelineEvent[];
  lang: Lang;
}) {
  const stage = deriveRequestStage(
    status,
    events.map((e) => e.event_type),
  );
  const en = lang === "en";

  if (stage.terminal) {
    return (
      <p className="inline-flex items-center gap-2 rounded-full bg-surface-2 px-3 py-1 text-xs font-bold text-ink-2 ring-1 ring-line">
        <span aria-hidden="true" className="h-2 w-2 rounded-full bg-ink-3" />
        {timelineEventLabel(stage.terminal, lang)}
      </p>
    );
  }

  const timeFor = (stageKey: string): string | null => {
    const hit = events.find((e) => e.event_type === stageKey);
    return hit ? hit.created_at : null;
  };

  return (
    <ol
      aria-label={en ? "Request progress" : "অনুরোধের অগ্রগতি"}
      className="flex flex-wrap items-start gap-x-1 gap-y-3"
    >
      {REQUEST_STAGES.map((key, i) => {
        const done = i < stage.index;
        const current = i === stage.index;
        const at = timeFor(key);
        return (
          <li key={key} className="flex min-w-0 items-start gap-1" aria-current={current ? "step" : undefined}>
            <div className="flex flex-col items-center gap-1">
              <span
                aria-hidden="true"
                className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${
                  done
                    ? "bg-brand text-white"
                    : current
                      ? "bg-brand-100 text-brand ring-2 ring-brand"
                      : "bg-surface-2 text-ink-3 ring-1 ring-line"
                }`}
              >
                {done ? "✓" : i + 1}
              </span>
              <span
                className={`max-w-24 text-center text-[11px] leading-tight sm:max-w-28 ${
                  current || done ? "font-bold text-ink" : "text-ink-3"
                }`}
              >
                {timelineEventLabel(key, lang)}
              </span>
              {at && (done || current) && (
                <span className="text-center text-[10px] leading-tight text-ink-3">
                  {fmtDate(at, lang)}
                </span>
              )}
            </div>
            {i < REQUEST_STAGES.length - 1 && (
              <span
                aria-hidden="true"
                className={`mx-1 mt-3 h-0.5 w-4 shrink-0 sm:w-6 ${done ? "bg-brand" : "bg-line"}`}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
