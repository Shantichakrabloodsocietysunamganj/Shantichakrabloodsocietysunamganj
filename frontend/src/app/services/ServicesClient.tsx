"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";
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
import Reveal from "@/components/Reveal";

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

      <Reveal className="mt-8">
        <section aria-labelledby="service-journeys">
          <h2 id="service-journeys" className="font-display text-xl font-bold text-ink">
            {tx("Choose your next step")}
          </h2>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {[
              { title: "I need blood", description: "Post a blood request, then keep its link to check the status. For urgent care, contact a hospital directly.", href: "/request-blood", action: "Request blood", nextHref: "/track", next: "Track a request" },
              { title: "I want to donate blood", description: "Check donation eligibility and register your interest. Registration does not guarantee a match or disclose your phone number publicly.", href: "/become-donor", action: "Register as a donor", nextHref: "/eligibility", next: "Check eligibility" },
              { title: "Member and office work", description: "Sign in for your dashboard and dues. Staff tools are available only with the required permissions.", href: "/dashboard", action: "Open dashboard", nextHref: "/dashboard/dues", next: "My dues" },
            ].map((journey) => (
              <Reveal key={journey.href} variant="scale">
                <Card variant="interactive" as="article" className="flex h-full flex-col">
                  <CardHeader title={tx(journey.title)} titleAs="h3" />
                  <CardBody className="flex flex-1 flex-col">
                    <p className="flex-1 text-sm text-ink-2">{tx(journey.description)}</p>
                    <Link className="btn-primary mt-4 text-center" href={journey.href}>
                      {tx(journey.action)}
                    </Link>
                    <Link
                      className="mt-3 inline-flex min-h-11 items-center justify-center text-sm font-semibold text-brand underline"
                      href={journey.nextHref}
                    >
                      {tx(journey.next)}
                    </Link>
                  </CardBody>
                </Card>
              </Reveal>
            ))}
          </div>
        </section>
      </Reveal>

      <Reveal className="mx-auto mt-8 max-w-2xl">
        <SearchField
          value={q}
          onChange={setQ}
          placeholder={tx("যেমন: দাতা, সামঞ্জস্যতা, ট্র্যাক, SOS")}
          ariaLabel={tx("সেবা খুঁজুন…")}
          id="service-search"
        />
        <p className="mt-2 text-center text-xs text-ink-3">
          {tx("Ctrl+K দিয়ে যেকোনো সেবা খুঁজুন")}
        </p>
      </Reveal>

      <Reveal className="mt-6">
        <FilterBar label={tx("সেবার ধরন দিয়ে ফিল্টার")}>
          <FilterChip active={filter === "all"} onClick={() => setFilter("all")}>
            {tx("সব সেবা")}
          </FilterChip>
          {SERVICE_CATEGORIES.map((c) => (
            <FilterChip key={c.id} active={filter === c.id} onClick={() => setFilter(c.id)}>
              {en ? c.titleEn : c.titleBn}
            </FilterChip>
          ))}
        </FilterBar>
      </Reveal>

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
        <Reveal className="mt-12">
          <EmptyState
            icon={<Search className="h-6 w-6" aria-hidden />}
            title={tx("কোনো সেবা মেলেনি")}
            description={tx("অন্য শব্দ দিয়ে খুঁজুন, অথবা সব সেবা দেখুন।")}
            action={{
              label: tx("সব সেবা"),
              onClick: () => {
                setQ("");
                setFilter("all");
              },
            }}
          />
        </Reveal>
      ) : (
        <div className="mt-12 space-y-14">
          {grouped.map(({ cat, items }) => (
            <Reveal key={cat.id}>
              <section aria-labelledby={`cat-${cat.id}`}>
                <div className="mb-5">
                  <h2 id={`cat-${cat.id}`} className="font-display text-xl font-bold text-ink">
                    {en ? cat.titleEn : cat.titleBn}
                  </h2>
                  <p className="mt-1 text-sm text-ink-3">{en ? cat.blurbEn : cat.blurbBn}</p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((s, i) => (
                    <Reveal key={s.id} delay={(i % 3) * 90}>
                      <ServiceCard item={s} lang={lang} />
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

function ServiceCard({ item, lang }: { item: ServiceItem; lang: "bn" | "en" }) {
  const badge = serviceBadge(item, lang);
  return (
    <Link href={item.href} className="group block h-full">
      <Card variant="interactive" className="flex h-full flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-tint text-brand">
            <ServiceIcon name={item.icon} className="h-5 w-5" />
          </span>
          {badge && <ServiceBadge label={badge} />}
        </div>
        <h3 className="mt-3 font-display text-lg font-bold text-ink group-hover:text-brand">
          {serviceTitle(item, lang)}
        </h3>
        <p className="mt-1.5 flex-1 text-sm leading-relaxed text-ink-2">{serviceDesc(item, lang)}</p>
        <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand transition group-hover:translate-x-0.5">
          {tr("খুলুন →", lang)}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </Card>
    </Link>
  );
}
