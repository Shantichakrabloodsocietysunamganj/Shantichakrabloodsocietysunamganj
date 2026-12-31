"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import PersonCard from "./PersonCard";
import {
  groupByTier,
  orderedMembers,
  tierLabel,
  tierOf,
  type CommitteeMember,
} from "@/lib/committee";
import { t, type Lang } from "@/lib/i18n";
import { num } from "@/lib/format";

/** কতটা দূরে থাকা কার্ড পর্দায় থাকবে — বাকিগুলো DOM-এ থাকে, কিন্তু অদৃশ্য। */
const MAX_OFFSET = 3;

/**
 * CommitteeStage — কমিটির ৩ডি কাভারফ্লো স্টেজ।
 *
 * নকশার সিদ্ধান্ত (কারণসহ):
 * - **৩ডি শুধু CSS-এ**: JS কেবল `--d` (কেন্দ্র থেকে দূরত্ব) বসায়; transform
 *   হিসাব করে CSS। ফলে অ্যানিমেশন কম্পোজিটরে চলে, মেইন-থ্রেড ফাঁকা থাকে,
 *   আর JS ছাড়াও সার্ভার-রেন্ডার করা দৃশ্যটি ঠিক দেখায়।
 * - **`prefers-reduced-motion`**: CSS নিজেই স্টেজ ভেঙে সাধারণ গ্রিড করে দেয়
 *   আর এই কম্পোনেন্ট অটোপ্লে/কন্ট্রোল বন্ধ রাখে — ব্যবহারকারীকে "কম অ্যানিমেশন"
 *   চাওয়ার জন্য দ্বিতীয়বার কিছু করতে হয় না।
 * - **নিষ্ক্রিয় কার্ড `aria-hidden`**: ২৩টি কার্ডের মধ্যে যেগুলো পর্দায় নেই,
 *   স্ক্রিন-রিডার সেগুলো পড়বে না। (reduced-motion-এ সব কার্ড দৃশ্যমান, তাই
 *   তখন `aria-hidden` বসানো হয় না — নইলে উল্টো সমস্যা হতো।)
 * - **অটোপ্লে ডিফল্টে চালু** — স্লাইডশো নিজে নিজে চলবে; কম-অ্যানিমেশন
 *   পছন্দ থাকলে শুরু থেকেই বন্ধ। hover/ফোকাস/ট্যাব-লুকানোতে বিরতি দেয়,
 *   আর থামানোর বাটন সবসময় আছে (WCAG 2.2.2)।
 */
export default function CommitteeStage({
  people,
  lang,
}: {
  people: CommitteeMember[];
  lang: Lang;
}) {
  // স্টেজে **সবাই** — স্তর-ট্যাব কেবল সেই স্তরের প্রথম সদস্যে লাফ দেয়।
  // (একটি স্তরে সীমাবদ্ধ করলে প্রতিষ্ঠাতা স্তরে স্লাইডশো "১ / ১" হয়ে
  // অর্থহীন দেখাত; আর পুরো কমিটি একবারে ঘুরে দেখাই মূল উদ্দেশ্য।)
  const groups = useMemo(() => groupByTier(people), [people]);
  const everyone = useMemo(() => orderedMembers(people), [people]);
  const [index, setIndex] = useState(0);
  const [reduced, setReduced] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [announce, setAnnounce] = useState("");
  const [paused, setPaused] = useState(false);
  const pointerStart = useRef<number | null>(null);

  const list = everyone;
  const total = list.length;
  const safeIndex = total === 0 ? 0 : ((index % total) + total) % total;
  const currentTier = total === 0 ? null : tierOf(list[safeIndex]);

  /* কম-অ্যানিমেশন পছন্দ — একবার পড়ি, তারপর বদলালে সেটাও ধরব। */
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setReduced(mq.matches);
      if (mq.matches) setPlaying(false);
    };
    sync();
    // অটোপ্লে ডিফল্টে চালু — স্লাইডশো নিজে নিজে চলবে; ব্যবহারকারী চাইলে
    // থামানোর বাটন দিয়ে থামাতে পারেন।
    if (!mq.matches) setPlaying(true);
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const goTo = useCallback(
    (next: number) => {
      if (total === 0) return;
      const wrapped = ((next % total) + total) % total;
      setIndex(wrapped);
      const person = list[wrapped];
      setAnnounce(
        `${num(wrapped + 1, lang)} / ${num(total, lang)} — ${person.name}, ${person.role}`,
      );
    },
    [lang, list, total],
  );

  const step = useCallback((delta: number) => goTo(safeIndex + delta), [goTo, safeIndex]);

  /* অটোপ্লে — ডিফল্টে চালু; hover/ফোকাস/ট্যাব-লুকানোতে বিরতি। */
  useEffect(() => {
    if (!playing || reduced || paused || total < 2) return;
    const timer = window.setInterval(() => goTo(safeIndex + 1), 6000);
    return () => window.clearInterval(timer);
  }, [playing, reduced, paused, total, goTo, safeIndex]);

  /* ট্যাব পেছনে গেলে অটোপ্লে থামুক — অদৃশ্যে ছবি বদলানো অর্থহীন। */
  useEffect(() => {
    if (!playing) return;
    const onVisibility = () => setPaused(document.visibilityState === "hidden");
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [playing]);

  const onKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (total < 2) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      step(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      step(1);
    } else if (event.key === "Home") {
      event.preventDefault();
      goTo(0);
    } else if (event.key === "End") {
      event.preventDefault();
      goTo(total - 1);
    }
  };

  const carouselRole = lang === "bn" ? "ক্যারাউজেল" : "carousel";

  if (total === 0) {
    return (
      <p className="rounded-2xl border border-line bg-surface-2 p-6 text-center text-sm text-ink-2">
        {t("committee.empty", lang)}
      </p>
    );
  }

  return (
    <section
      role="region"
      aria-roledescription={carouselRole}
      aria-label={t("committee.ariaLabel", lang)}
      onKeyDown={onKeyDown}
      onPointerEnter={() => playing && setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => playing && setPaused(true)}
      onBlur={() => setPaused(false)}
      className="mt-8"
    >
      {/* ---- স্তর-ট্যাব ---- */}
      {groups.length > 1 && (
        <div
          role="group"
          aria-label={t("committee.tiers", lang)}
          className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] justify-start sm:flex-wrap sm:justify-center sm:overflow-visible [&::-webkit-scrollbar]:hidden"
        >
          {groups.map((g) => {
            const isCurrent = g.tier === currentTier;
            return (
              <button
                key={g.tier}
                type="button"
                aria-pressed={isCurrent}
                onClick={() => {
                  const target = list.findIndex((p) => tierOf(p) === g.tier);
                  goTo(target < 0 ? 0 : target);
                }}
                className={`committee-tab shrink-0 whitespace-nowrap rounded-full border px-3.5 py-2 text-sm font-semibold transition-all duration-200 hover:-translate-y-px active:scale-95 ${
                  isCurrent
                    ? "border-brand bg-brand text-white"
                    : "border-line bg-surface text-ink-2 hover:border-brand hover:text-brand-text"
                }`}
              >
                {tierLabel(g.tier, lang)}
                <span className={isCurrent ? "ml-1.5 opacity-80" : "ml-1.5 text-ink-3"}>
                  {num(g.people.length, lang)}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* ---- ৩ডি স্টেজ ---- */}
      <div className="committee-stage mt-7">
        <div
          className="committee-track"
          onPointerDown={(e) => {
            pointerStart.current = e.clientX;
          }}
          onPointerUp={(e) => {
            const start = pointerStart.current;
            pointerStart.current = null;
            if (start === null || total < 2) return;
            const delta = e.clientX - start;
            if (Math.abs(delta) < 40) return;
            step(delta > 0 ? -1 : 1);
          }}
        >
          {list.map((person, i) => {
            const offset = i - safeIndex;
            const distance = Math.min(Math.abs(offset), MAX_OFFSET + 1);
            const far = Math.abs(offset) > MAX_OFFSET;
            return (
              <PersonCard
                key={person.id}
                person={person}
                lang={lang}
                ariaHidden={!reduced && far}
                active={offset === 0}
                // ট্যাব-ক্রমে কেবল কেন্দ্রের কার্ডের সোশ্যাল লিংক — নইলে
                // ২২ কার্ডের লিংক পেরোতে কীবোর্ড ব্যবহারকারী হয়রান হতেন।
                // কম-অ্যানিমেশনে স্টেজ গ্রিড হয়ে যায়, তখন সবই দৃশ্যমান।
                interactive={reduced || offset === 0}
                className={far ? "is-far" : ""}
                style={
                  {
                    "--d": offset,
                    "--ad": distance,
                    "--z": 100 - distance,
                  } as React.CSSProperties
                }
              />
            );
          })}
        </div>

        {total > 1 && (
          <>
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label={t("committee.prev", lang)}
              className="committee-arrow committee-arrow--prev"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label={t("committee.next", lang)}
              className="committee-arrow committee-arrow--next"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      {/* ---- কন্ট্রোল: গণনা · ডট · pause ---- */}
      <div className="committee-controls mt-5 flex flex-wrap items-center justify-center gap-3">
        {total > 1 && (
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label={t("committee.prev", lang)}
            className="committee-arrow--inline inline-flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface text-ink-2 sm:hidden"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
        <p className="text-sm font-semibold text-ink-2" aria-hidden="true">
          {num(safeIndex + 1, lang)} / {num(total, lang)}
        </p>
        {total > 1 && (
          <button
            type="button"
            onClick={() => step(1)}
            aria-label={t("committee.next", lang)}
            className="committee-arrow--inline inline-flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface text-ink-2 sm:hidden"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
        {total > 1 && total <= 12 && (
          <div className="flex items-center gap-1.5">
            {list.map((person, i) => (
              <button
                key={person.id}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`${num(i + 1, lang)} — ${person.name}`}
                aria-current={i === safeIndex ? "true" : undefined}
                className={`h-2.5 rounded-full transition-all ${
                  i === safeIndex ? "w-6 bg-brand" : "w-2.5 bg-line-strong hover:bg-brand/60"
                }`}
              />
            ))}
          </div>
        )}
        {total > 1 && !reduced && (
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-pressed={playing}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line px-3 text-xs font-semibold text-ink-2 hover:border-brand hover:text-brand-text"
          >
            {playing ? (
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {playing ? t("committee.pause", lang) : t("committee.play", lang)}
          </button>
        )}
      </div>

      {/* স্ক্রিন-রিডার শোনে — কেবল ব্যবহারকারীর নিজের চাপে; অটোপ্লে চললে চুপ। */}
      <p aria-live={playing ? "off" : "polite"} aria-atomic="true" className="sr-only">
        {announce}
      </p>
    </section>
  );
}
