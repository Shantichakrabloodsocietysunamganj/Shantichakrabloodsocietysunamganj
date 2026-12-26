"use client";

// জরুরি ডিরেক্টরির হাসপাতাল/ব্লাড ব্যাংক অংশ — নাম, এলাকা বা ধরন দিয়ে
// খোঁজা যায়। ডেটা `data/emergency.ts`-এ এক জায়গায় থাকে; এখানে শুধু ফিল্টার।

import { useMemo, useState } from "react";
import Link from "next/link";
import { MapPin, PhoneCall, Search } from "lucide-react";
import ServiceIcon from "@/components/ui/ServiceIcon";
import {
  facilityTypeIcon,
  facilityTypeLabel,
  sunamganjFacilities,
  sunamganjNote,
  sylhetFacilities,
  type Facility,
} from "@/data/emergency";
import { numLocaleOf } from "@/lib/format";
import CallLink from "@/components/CallLink";
import { useTr } from "@/lib/useLang";

type Filter = "all" | "sunamganj" | "sylhet" | "bloodbank";

function matches(facility: Facility, term: string, labels: (value: string) => string) {
  if (!term) return true;
  const haystack = [
    labels(facility.name),
    labels(facility.area),
    labels(facility.note ?? ""),
    labels(facilityTypeLabel[facility.type]),
  ]
    .join(" ")
    .toLocaleLowerCase();
  return haystack.includes(term);
}

function FacilityCard({
  facility,
  district,
  labels,
}: {
  facility: Facility;
  district: string;
  labels: (value: string) => string;
}) {
  return (
    <div className="card flex h-full flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <h4 className="font-semibold leading-snug text-ink">{labels(facility.name)}</h4>
        {facility.bloodBank && (
          <span className="shrink-0 rounded-full bg-blood-50 px-2.5 py-1 text-xs font-semibold text-blood ring-1 ring-blood-200 dark:bg-blood-950 dark:text-blood-300">
            {labels("ব্লাড ব্যাংক হিসেবে তালিকাভুক্ত")}
          </span>
        )}
      </div>
      <p className="mt-1.5 flex items-center gap-1 text-sm text-ink-2">
        <MapPin className="h-3.5 w-3.5 shrink-0 text-ink-3" strokeWidth={1.8} aria-hidden="true" />
        {labels(facility.area)}
      </p>
      <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-3">
        <ServiceIcon name={facilityTypeIcon[facility.type]} className="h-3.5 w-3.5 shrink-0" />
        {labels(facilityTypeLabel[facility.type])}
        {facility.note ? ` • ${labels(facility.note)}` : ""}
      </p>
      <div className="mt-auto flex flex-wrap gap-2 pt-4">
        {facility.phones.map((phone) => (
          <CallLink
            key={phone}
            phone={phone}
            facilityType={facility.type}
            district={district}
            className="btn-outline btn-sm gap-1.5 text-sm font-semibold"
          >
            <PhoneCall className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
            {phone}
          </CallLink>
        ))}
      </div>
    </div>
  );
}

export default function EmergencyFacilities() {
  const { t: tx, lang } = useTr();
  const [term, setTerm] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const search = term.trim().toLocaleLowerCase();

  const sunamganj = useMemo(() => {
    if (filter === "sylhet") return [];
    return sunamganjFacilities.filter(
      (facility) =>
        (filter !== "bloodbank" || facility.bloodBank) && matches(facility, search, tx),
    );
  }, [filter, search, tx]);

  const sylhet = useMemo(() => {
    if (filter === "sunamganj") return [];
    return sylhetFacilities.filter(
      (facility) =>
        (filter !== "bloodbank" || facility.bloodBank) && matches(facility, search, tx),
    );
  }, [filter, search, tx]);

  const total = sunamganj.length + sylhet.length;

  const chips: { id: Filter; label: string }[] = [
    { id: "all", label: tx("সব") },
    { id: "sunamganj", label: tx("সুনামগঞ্জ") },
    { id: "sylhet", label: tx("সিলেট") },
    { id: "bloodbank", label: tx("ব্লাড ব্যাংক") },
  ];

  return (
    <section className="mt-14" aria-labelledby="emergency-facilities">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="emergency-facilities" className="font-display text-xl font-bold text-ink">
            {tx("হাসপাতাল ও ব্লাড ব্যাংক")}
          </h2>
          <p className="mt-1 text-sm text-ink-2">
            {tx("নাম, এলাকা বা ধরন লিখে খুঁজুন। বেরোনোর আগে ফোন করে নিশ্চিত করুন।")}
          </p>
        </div>
        <Link href="/contact" className="inline-flex min-h-11 items-center text-sm font-semibold text-brand hover:underline">
          {tx("নম্বর ভুল বা বদলে গেছে? জানান")}
        </Link>
      </div>

      <div className="mt-4">
        <label className="sr-only" htmlFor="emergency-search">
          {tx("হাসপাতাল বা ব্লাড ব্যাংক খুঁজুন")}
        </label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3"
            aria-hidden="true"
          />
          <input
            id="emergency-search"
            type="search"
            className="input h-12 pl-10"
            placeholder={tx("যেমন: ওসমানী, সিলেট, ব্লাড ব্যাংক")}
            value={term}
            maxLength={80}
            autoComplete="off"
            onChange={(event) => setTerm(event.target.value)}
          />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {chips.map((chip) => {
          const active = filter === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(chip.id)}
              className={`min-h-11 rounded-full px-4 text-sm font-semibold transition ${
                active
                  ? "bg-brand-600 text-white shadow-sm"
                  : "bg-surface text-ink-2 ring-1 ring-line hover:bg-tint hover:text-brand"
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      <p className="mt-3 text-sm text-ink-2" aria-live="polite" aria-atomic="true">
        {total.toLocaleString(numLocaleOf(lang))} {tx("প্রতিষ্ঠান")}
      </p>

      {total === 0 ? (
        <div className="mt-5 rounded-2xl border border-line bg-surface p-8 text-center">
          <Search className="mx-auto h-8 w-8 text-ink-3" aria-hidden="true" />
          <h3 className="mt-3 text-lg font-bold text-ink">{tx("কোনো প্রতিষ্ঠান মেলেনি")}</h3>
          <p className="mt-2 text-sm text-ink-2">
            {tx("অন্য শব্দ দিয়ে খুঁজুন বা ফিল্টার সরিয়ে সব দেখুন।")}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              className="btn-outline min-h-11"
              onClick={() => {
                setTerm("");
                setFilter("all");
              }}
            >
              {tx("সব দেখুন")}
            </button>
            <Link href="/contact" className="btn-primary min-h-11">
              {tx("নম্বর জানান")}
            </Link>
          </div>
        </div>
      ) : (
        <>
          {sunamganj.length > 0 && (
            <div className="mt-6">
              <h3 className="font-display text-lg font-bold text-ink">{tx("সুনামগঞ্জ জেলা")}</h3>
              <div className="mt-4 grid gap-5 md:grid-cols-2">
                {sunamganj.map((facility) => (
                  <FacilityCard key={facility.name} facility={facility} district={tx("সুনামগঞ্জ")} labels={tx} />
                ))}
                <div className="card flex h-full flex-col justify-center bg-surface-2 p-5">
                  <p className="font-semibold text-ink">{tx("উপজেলা স্বাস্থ্য কমপ্লেক্স")}</p>
                  <p className="mt-2 text-sm leading-relaxed text-ink-2">{tx(sunamganjNote)}</p>
                </div>
              </div>
            </div>
          )}

          {sylhet.length > 0 && (
            <div className="mt-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-display text-lg font-bold text-ink">
                  {tx("সিলেটের হাসপাতাল ও ব্লাড ব্যাংক")}
                </h3>
                <span className="rounded-full bg-surface-2 px-3 py-1 text-xs font-medium text-ink-2">
                  {tx("ব্লাড ব্যাংকের তথ্য নিশ্চিত করুন")}
                </span>
              </div>
              <div className="mt-4 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {sylhet.map((facility) => (
                  <FacilityCard key={facility.name} facility={facility} district={tx("সিলেট")} labels={tx} />
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
