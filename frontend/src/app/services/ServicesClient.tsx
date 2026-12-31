"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock, Compass, Search } from "lucide-react";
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
import { tr } from "@/lib/i18n";
import ServiceIcon from "@/components/ui/ServiceIcon";
import ServiceBadge from "@/components/ui/ServiceBadge";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import FilterBar, { FilterChip } from "@/components/ui/FilterBar";
import { SearchField } from "@/components/ui/SearchField";
import TrustStrip from "@/components/ui/TrustStrip";
import Reveal from "@/components/Reveal";

type Filter = "all" | ServiceCategory;

const RECENT_KEY = "scs.recentServices";

export default function ServicesClient() {
  const { t: tx, lang, en } = useTr();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [recentIds, setRecentIds] = useState<string[]>([]);

  /* সম্প্রতি দেখা সেবা — ডিভাইসে সংরক্ষিত (কোনো ব্যক্তিগত তথ্য নয়)। */
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(RECENT_KEY);
      if (!raw) return;
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        setRecentIds(parsed.filter((id): id is string => typeof id === "string").slice(0, 4));
      }
    } catch {
      /* localStorage বন্ধ থাকলে চুপচাপ বাদ */
    }
  }, []);

  const remember = (id: string) => {
    setRecentIds((prev) => {
      const next = [id, ...prev.filter((x) => x !== id)].slice(0, 4);
      try {
        window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        /* উপেক্ষা */
      }
      return next;
    });
  };

  const recentItems = recentIds
    .map((id) => SERVICES.find((s) => s.id === id))
    .filter((s): s is ServiceItem => Boolean(s));

  /* সার্চ বক্স থেকে ↑↓ — ফলাফল-কার্ডে ফোকাস, Esc আবার সার্চে ফেরে। */
  const onSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const cards = Array.from(
      document.querySelectorAll<HTMLAnchorElement>("[data-service-link]"),
    );
    if (cards.length === 0) return;
    event.preventDefault();
    const index = cards.indexOf(document.activeElement as HTMLAnchorElement);
    const target =
      event.key === "ArrowDown"
        ? cards[index < 0 ? 0 : Math.min(index + 1, cards.length - 1)]
        : cards[index < 0 ? cards.length - 1 : Math.max(index - 1, 0)];
    target?.focus();
  };

  const counts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const s of SERVICES) map[s.category] = (map[s.category] ?? 0) + 1;
    return map;
  }, []);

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

  const resetTo = (next: Filter) => {
    setQ("");
    setFilter(next);
  };

  return (
    <div className="container-page pb-10 pt-8 sm:pt-10">
      {/* ---- হেডার ---- */}
      <header className="mx-auto max-w-2xl text-center">
        <span className="eyebrow">{tx("সেবা")}</span>
        <h1 className="page-title mt-3">{tx("Services and information")}</h1>
        <p className="mx-auto mt-3 max-w-xl text-ui-base text-ink-2">
          {tx(
            "Browse links for emergency information, donor registration, compatibility guidance, request records, and SOS sharing. Service availability and response are not guaranteed.",
          )}
        </p>
        <TrustStrip lang={lang} className="mt-4" />
      </header>

      {/* ---- "আমি কী চাই" — তিনটি পথ ---- */}
      <Reveal className="mt-8">
        <section aria-labelledby="service-journeys">
          <h2 id="service-journeys" className="flex items-center gap-2 font-display text-title-xs font-bold text-ink">
            <Compass className="h-4 w-4 text-brand" aria-hidden="true" />
            {tx("Choose your next step")}
          </h2>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            {[
              {
                title: "I need blood",
                description:
                  "Post a blood request, then keep its link to check the status. For urgent care, contact a hospital directly.",
                href: "/request-blood",
                action: "Request blood",
                nextHref: "/track",
                next: "Track a request",
                accent: "blood" as const,
              },
              {
                title: "I want to donate blood",
                description:
                  "Check donation eligibility and register your interest. Registration does not guarantee a match or disclose your phone number publicly.",
                href: "/become-donor",
                action: "Register as a donor",
                nextHref: "/eligibility",
                next: "Check eligibility",
                accent: "brand" as const,
              },
              {
                title: "Member and office work",
                description:
                  "Sign in for your dashboard and dues. Staff tools are available only with the required permissions.",
                href: "/dashboard",
                action: "Open dashboard",
                nextHref: "/dashboard/dues",
                next: "My dues",
                accent: "neutral" as const,
              },
            ].map((journey, i) => (
              <Reveal key={journey.href} variant="scale" delay={i * 80}>
                <Card
                  variant="interactive"
                  as="article"
                  className={`flex h-full flex-col border-t-[3px] ${
                    journey.accent === "blood"
                      ? "border-t-blood-600"
                      : journey.accent === "brand"
                        ? "border-t-brand-600"
                        : "border-t-line-strong"
                  }`}
                >
                  <CardHeader title={tx(journey.title)} titleAs="h3" />
                  <CardBody className="flex flex-1 flex-col">
                    <p className="flex-1 text-ui-sm text-ink-2">{tx(journey.description)}</p>
                    <Link
                      className={`${
                        journey.accent === "blood" ? "btn-blood" : "btn-primary"
                      } mt-4 min-h-11 text-center`}
                      href={journey.href}
                    >
                      {tx(journey.action)}
                    </Link>
                    <Link
                      className="mt-2 inline-flex min-h-11 items-center justify-center gap-1 text-ui-sm font-semibold text-brand hover:underline"
                      href={journey.nextHref}
                    >
                      {tx(journey.next)}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </CardBody>
                </Card>
              </Reveal>
            ))}
          </div>
        </section>
      </Reveal>

      {/* ---- আঠালো (sticky) অনুসন্ধান + ফিল্টার ---- */}
      <div className="sticky top-14 z-30 -mx-4 mt-8 border-y border-line bg-surface/95 px-4 py-2.5 backdrop-blur sm:top-16 sm:mx-0 sm:rounded-2xl sm:border sm:px-3 sm:shadow-card">
        <SearchField
          value={q}
          onChange={setQ}
          placeholder={tx("যেমন: দাতা, সামঞ্জস্যতা, ট্র্যাক, SOS")}
          ariaLabel={tx("সেবা খুঁজুন…")}
          id="service-search"
          onKeyDown={onSearchKeyDown}
        />
        <div className="mt-2 flex items-center gap-2">
          <div className="scroll-x flex flex-1 items-center gap-2">
            <FilterChip active={filter === "all"} onClick={() => setFilter("all")} count={SERVICES.length}>
              {tx("সব সেবা")}
            </FilterChip>
            {SERVICE_CATEGORIES.map((c) => (
              <FilterChip
                key={c.id}
                active={filter === c.id}
                onClick={() => setFilter(c.id)}
                count={counts[c.id] ?? 0}
              >
                {en ? c.titleEn : c.titleBn}
              </FilterChip>
            ))}
          </div>
        </div>
        <p className="mt-2 px-1 text-ui-xs text-ink-3">
          {en
            ? `${results.length} of ${SERVICES.length} services · ↓ to jump into results · Ctrl+K for anything`
            : `${SERVICES.length}টির মধ্যে ${results.length}টি সেবা · ↓ চাপলে ফলাফলে যাবে · Ctrl+K-তে সব খুঁজুন`}
        </p>
      </div>

      {/* ---- সম্প্রতি দেখা ---- */}
      {recentItems.length > 0 && !q.trim() && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-ui-xs font-semibold text-ink-3">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {en ? "Recently opened" : "সম্প্রতি খোলা"}
          </span>
          {recentItems.map((s) => (
            <Link
              key={s.id}
              href={s.href}
              onClick={() => remember(s.id)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 text-ui-sm font-medium text-ink-2 transition-colors hover:border-brand-300 hover:text-brand"
            >
              <ServiceIcon name={s.icon} className="h-3.5 w-3.5 text-brand" />
              {serviceTitle(s, lang)}
            </Link>
          ))}
        </div>
      )}

      {/* ---- বিষয়ভিত্তিক ঝাঁপ-লিংক ---- */}
      {!q.trim() && filter === "all" && (
        <nav aria-label={en ? "Jump to category" : "ক্যাটাগরিতে যান"} className="mt-5">
          <div className="scroll-x flex items-center gap-2">
            {SERVICE_CATEGORIES.map((c) => (
              <a
                key={c.id}
                href={`#cat-${c.id}`}
                className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 text-ui-sm font-semibold text-ink-2 transition-colors hover:border-brand-300 hover:text-brand"
              >
                {en ? c.titleEn : c.titleBn}
                <span className="rounded-full bg-surface-3 px-1.5 text-ui-xs font-bold text-ink-2">
                  {counts[c.id] ?? 0}
                </span>
              </a>
            ))}
          </div>
        </nav>
      )}

      <div className="mt-5 flex justify-center">
        <Link
          href="/match"
          className="inline-flex min-h-11 items-center gap-2 rounded-2xl bg-gradient-to-r from-brand-700 to-blood-600 px-5 text-ui-sm font-semibold text-white shadow-card transition-shadow hover:shadow-card-hover"
        >
          {tx("কী লাগবে জানি না?")}{" "}
          <span className="opacity-80">
            {tx("Answer 3 questions to see relevant pages and possible next steps.")}
          </span>
        </Link>
      </div>

      {results.length === 0 ? (
        <Reveal className="mt-8">
          <EmptyState
            icon={<Search className="h-6 w-6" aria-hidden />}
            title={tx("কোনো সেবা মেলেনি")}
            description={tx("অন্য শব্দ দিয়ে খুঁজুন, অথবা সব সেবা দেখুন।")}
            action={{
              label: tx("সব সেবা"),
              onClick: () => resetTo("all"),
            }}
          />
        </Reveal>
      ) : (
        <div className="mt-8 space-y-10">
          {grouped.map(({ cat, items }) => (
            <Reveal key={cat.id}>
              <section
                id={`cat-${cat.id}`}
                aria-labelledby={`cat-${cat.id}-title`}
                className="scroll-mt-40"
              >
                <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-3">
                  <div>
                    <h2
                      id={`cat-${cat.id}-title`}
                      className="font-display text-title-xs font-bold text-ink"
                    >
                      {en ? cat.titleEn : cat.titleBn}
                      <span className="ml-2 align-middle text-ui-xs font-semibold text-ink-3">
                        {items.length}
                      </span>
                    </h2>
                    <p className="mt-1 text-ui-sm text-ink-3">{en ? cat.blurbEn : cat.blurbBn}</p>
                  </div>
                  <a
                    href={`#service-search`}
                    className="inline-flex min-h-11 items-center gap-1 text-ui-sm font-semibold text-brand hover:underline"
                  >
                    {en ? "Back to search" : "সার্চে ফিরুন"}
                  </a>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((s, i) => (
                    <Reveal key={s.id} delay={(i % 3) * 70}>
                      <ServiceCard item={s} lang={lang} onOpen={remember} />
                    </Reveal>
                  ))}
                </div>
              </section>
            </Reveal>
          ))}
        </div>
      )}
    </div>
  );
}

function ServiceCard({
  item,
  lang,
  onOpen,
}: {
  item: ServiceItem;
  lang: "bn" | "en";
  onOpen: (id: string) => void;
}) {
  const badge = serviceBadge(item, lang);
  return (
    <Link
      href={item.href}
      data-service-link
      onClick={() => onOpen(item.id)}
      className="group block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/40"
    >
      <Card variant="interactive" className="flex h-full flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-tint text-brand transition-colors group-hover:bg-brand-600 group-hover:text-white">
            <ServiceIcon name={item.icon} className="h-5 w-5" />
          </span>
          {badge && <ServiceBadge label={badge} />}
        </div>
        <h3 className="mt-3 font-display text-ui-lg font-bold text-ink group-hover:text-brand">
          {serviceTitle(item, lang)}
        </h3>
        <p className="mt-1.5 flex-1 text-ui-sm leading-relaxed text-ink-2">
          {serviceDesc(item, lang)}
        </p>
        <span className="mt-4 inline-flex items-center gap-1 text-ui-sm font-semibold text-brand">
          <span className="transition-transform group-hover:translate-x-0.5">
            {tr("খুলুন →", lang)}
          </span>
        </span>
      </Card>
    </Link>
  );
}
