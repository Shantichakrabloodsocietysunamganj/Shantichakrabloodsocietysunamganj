// হোম পেজের কর্মসূচি কার্ড। app/page.tsx থেকে আলাদা করা।
import { CalendarDays, MapPin, PhoneCall } from "lucide-react";
import { site } from "@/data/site";
import { numLocaleOf, shortDate } from "@/lib/format";
import { tr, type Lang } from "@/lib/i18n";
import { SmartImage } from "@/components/ui/SmartImage";

export default function EventCard({
  event,
  lang,
  past = false,
}: {
  event: any;
  lang: string;
  past?: boolean;
}) {
  const tx = (v: string) => tr(v, lang as Lang);
  return (
    <article className={`overflow-hidden rounded-2xl border border-line bg-surface shadow-xs transition-all duration-200 hover:shadow-card ${past ? "opacity-75" : ""}`}>
      {event.cover_url && (
        <div className="relative h-36 w-full overflow-hidden">
          <SmartImage
            src={event.cover_url}
            alt={`${tx(event.title)} — ${tx("রক্তদান কর্মসূচি, সুনামগঞ্জ")}`}
            sizes="(max-width: 640px) 100vw, 33vw"
            className="h-full w-full object-cover"
          />
        </div>
      )}
      <div className="p-4">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-tint px-2.5 py-1 text-ui-xs font-semibold text-on-tint">
          <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
          {shortDate(event.event_date, lang as Lang)}
        </span>
        <h3 className="mt-2 font-display text-ui-base font-bold text-ink">
          {tx(event.title)}
        </h3>
        {event.location && (
          <p className="mt-1 flex items-center gap-1 text-ui-xs text-ink-2">
            <MapPin
              className="h-3.5 w-3.5 shrink-0 text-ink-3"
              aria-hidden="true"
            />
            {event.location}
          </p>
        )}
        {event.description && (
          <p className="mt-1.5 line-clamp-2 text-ui-sm text-ink-2">
            {event.description}
          </p>
        )}
        {!past && (
          <a
            href={`tel:${site.phone}`}
            className="btn-outline mt-4 min-h-11 w-full justify-center"
          >
            <PhoneCall className="h-4 w-4" aria-hidden="true" />
            {tx("কল করুন")}
          </a>
        )}
      </div>
    </article>
  );
}
