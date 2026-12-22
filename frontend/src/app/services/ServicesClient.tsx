"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  SERVICE_CATEGORIES,
  SERVICES,
  searchServices,
  serviceBadge,
  serviceDesc,
  serviceTitle,
  type ServiceCategory,
  type ServiceItem,
} from "@/data/services";
import { useTr } from "@/lib/useLang";
import ServiceIcon from "@/components/ui/ServiceIcon";
import { Search } from "lucide-react";
import ServiceBadge from "@/components/ui/ServiceBadge";
import { tr } from "@/lib/i18n";

type Filter = "all" | ServiceCategory;

export default function ServicesClient() {
  const { t: tx, lang, en } = useTr();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const results = useMemo(() => {
    const list = q.trim() ? searchServices(q) : SERVICES;
    return filter === "all" ? list : list.filter((s) => s.category === filter);
  }, [q, filter]);

  const grouped = useMemo(() => {
    return SERVICE_CATEGORIES.map((cat) => ({
      cat,
      items: results.filter((s) => s.category === cat.id),
    })).filter((g) => g.items.length > 0);
  }, [results]);

  return (
    <div className="container-page py-12">
      <header className="mx-auto max-w-2xl text-center">
        <span className="eyebrow">{tx("সেবা")}</span>
        <h1 className="page-title mt-3">{tx("Services and information")}</h1>
        <p className="mx-auto mt-4 max-w-xl text-ink-2">
          {tx(
            "Browse links for emergency information, donor registration, compatibility guidance, request records, and SOS sharing. Service availability and response are not guaranteed.",
          )}
        </p>
      </header>

      <section className="mt-8" aria-labelledby="service-journeys">
        <h2 id="service-journeys" className="font-display text-xl font-bold text-ink">{tx("Choose your next step")}</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {[
            { title: "I need blood", description: "Post a blood request, then keep its link to check the status. For urgent care, contact a hospital directly.", href: "/request-blood", action: "Request blood", nextHref: "/track", next: "Track a request" },
            { title: "I want to donate blood", description: "Check donation eligibility and register your interest. Registration does not guarantee a match or disclose your phone number publicly.", href: "/become-donor", action: "Register as a donor", nextHref: "/eligibility", next: "Check eligibility" },
            { title: "Member and office work", description: "Sign in for your dashboard and dues. Staff tools are available only with the required permissions.", href: "/dashboard", action: "Open dashboard", nextHref: "/dashboard/dues", next: "My dues" },
          ].map((journey) => (
            <article key={journey.href} className="card flex min-w-0 flex-col p-5">
              <h3 className="font-display text-lg font-bold text-ink">{tx(journey.title)}</h3>
              <p className="mt-2 flex-1 text-sm text-ink-2">{tx(journey.description)}</p>
              <Link className="btn-primary mt-4 text-center" href={journey.href}>{tx(journey.action)}</Link>
              <Link className="mt-3 inline-flex min-h-11 items-center justify-center text-sm font-semibold text-brand underline" href={journey.nextHref}>{tx(journey.next)}</Link>
            </article>
          ))}
        </div>
      </section>

      <div className="mx-auto mt-8 max-w-2xl">
        <label className="sr-only" htmlFor="service-search">
          {tx("সেবা খুঁজুন…")}
        </label>
        <input
          id="service-search"
          className="input h-12 text-base"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={tx("যেমন: দাতা, সামঞ্জস্যতা, ট্র্যাক, SOS")}
          autoComplete="off"
        />
        <p className="mt-2 text-center text-xs text-ink-3">
          {tx("Ctrl+K দিয়ে যেকোনো সেবা খুঁজুন")}
        </p>
      </div>

      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <FilterChip active={filter === "all"} onClick={() => setFilter("all")}>
          {tx("সব সেবা")}
        </FilterChip>
        {SERVICE_CATEGORIES.map((c) => (
          <FilterChip key={c.id} active={filter === c.id} onClick={() => setFilter(c.id)}>
            {en ? c.titleEn : c.titleBn}
          </FilterChip>
        ))}
      </div>

      <div className="mt-6 flex justify-center">
        <Link
          href="/match"
          className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-brand-700 to-blood-600 px-5 py-3 text-sm font-semibold text-white shadow-card"
        >
          {tx("কী লাগবে জানি না?")}{" "}
          <span className="opacity-80">{tx("Answer 3 questions to see relevant pages and possible next steps.")}</span>
        </Link>
      </div>

      {results.length === 0 ? (
        <div className="mx-auto mt-12 max-w-md card p-10 text-center">
          <Search className="mx-auto mb-3 h-10 w-10 text-ink-3" aria-hidden />
          <p className="mt-3 font-semibold text-ink">{tx("কোনো সেবা মেলেনি")}</p>
          <p className="mt-1 text-sm text-ink-2">
            {tx("অন্য শব্দ দিয়ে খুঁজুন, অথবা সব সেবা দেখুন।")}
          </p>
          <button
            type="button"
            className="btn-outline mt-4"
            onClick={() => {
              setQ("");
              setFilter("all");
            }}
          >
            {tx("সব সেবা")}
          </button>
        </div>
      ) : (
        <div className="mt-12 space-y-14">
          {grouped.map(({ cat, items }) => (
            <section key={cat.id} id={cat.id}>
              <div className="mb-5">
                <h2 className="font-display text-xl font-bold text-ink">
                  {en ? cat.titleEn : cat.titleBn}
                </h2>
                <p className="mt-1 text-sm text-ink-3">{en ? cat.blurbEn : cat.blurbBn}</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((s) => (
                  <ServiceCard key={s.id} item={s} lang={lang} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
        active
          ? "bg-brand-600 text-white shadow-sm"
          : "bg-surface text-ink-2 ring-1 ring-line hover:bg-tint hover:text-brand "
      }`}
    >
      {children}
    </button>
  );
}

function ServiceCard({ item, lang }: { item: ServiceItem; lang: "bn" | "en" }) {
  const badge = serviceBadge(item, lang);
  return (
    <Link href={item.href} className="card-hover group flex h-full flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-tint text-brand">
          <ServiceIcon name={item.icon} className="h-5 w-5" />
        </span>
        {badge && <ServiceBadge label={badge} />}
      </div>
      <h3 className="mt-3 font-display text-lg font-bold text-ink group-hover:text-brand">
        {serviceTitle(item, lang)}
      </h3>
      <p className="mt-1.5 flex-1 text-sm leading-relaxed text-ink-2">{serviceDesc(item, lang)}</p>
      <span className="mt-4 text-sm font-semibold text-brand transition group-hover:translate-x-0.5">
        {tr("খুলুন →", lang)}
      </span>
    </Link>
  );
}
