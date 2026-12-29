"use client";

// ড্যাশবোর্ড হোমের "আজকের কাজ" — পদ অনুযায়ী লাইভ সংখ্যাসহ কার্ড।
// কোন কার্ড দেখাবে তা lib/todayTasks.ts ঠিক করে। ডেটা লোড ব্যর্থ হলে
// সেই কার্ড চুপচাপ বাদ যায় — পুরো পাতা ভাঙে না।

import { useEffect, useState } from "react";
import Link from "next/link";
import { ClipboardCheck, PhoneCall, Users, Wallet, ArrowRight } from "lucide-react";
import { todayTaskCards, type TaskKind } from "@/lib/todayTasks";
import { num } from "@/lib/format";
import { Card } from "@/components/ui/Card";
import { useTr } from "@/lib/useLang";
import { getBrowserClient } from "@/lib/supabase/lazy";

type Counts = Partial<Record<TaskKind, number>>;

export default function TodayTasks({ role }: { role: string | null }) {
  const { t, lang, en } = useTr();
  const [counts, setCounts] = useState<Counts>({});
  const [loaded, setLoaded] = useState(false);
  const cards = todayTaskCards(role);

  useEffect(() => {
    let cancelled = false;
    setCounts({});
    setLoaded(false);
    const year = new Date().getFullYear();
    const want = new Set(cards.map((c) => c.kind));

    (async () => {
      // ক্লায়েন্ট এখানেই লোড হয় — ড্যাশবোর্ডের প্রথম বান্ডলে supabase-js নেই।
      const supabase = await getBrowserClient();
      const next: Counts = {};
      const jobs: PromiseLike<void>[] = [];

      if (want.has("approvals")) {
        jobs.push(
          supabase
            .from("approval_requests")
            .select("id", { count: "exact", head: true })
            .eq("status", "pending")
            .then(({ count, error }) => {
              if (!error) next.approvals = count ?? 0;
            }),
        );
      }
      if (want.has("contact_reveal")) {
        jobs.push(
          supabase
            .rpc("list_contact_reveal_requests", { p_limit: 200 })
            .then(({ data, error }) => {
              if (!error && Array.isArray(data))
                next.contact_reveal = data.filter((r: any) => r.status === "pending").length;
            }),
        );
      }
      if (want.has("donor_phone")) {
        jobs.push(
          supabase.rpc("list_donor_phone_requests").then(({ data, error }) => {
            if (!error && Array.isArray(data))
              next.donor_phone = data.filter((r: any) => r.status === "pending").length;
          }),
        );
      }
      if (want.has("dues_arrears") || want.has("my_dues")) {
        jobs.push(
          supabase
            .rpc("get_dues_arrears", { p_year: year, p_through_month: null })
            .then(({ data, error }) => {
              if (error || !Array.isArray(data)) return;
              const rows = data as { due_count: number | string }[];
              const withDue = rows.filter((r) => Number(r.due_count) > 0);
              next.dues_arrears = withDue.length;
              next.my_dues = rows.reduce((s, r) => s + Number(r.due_count || 0), 0);
            }),
        );
      }

      await Promise.allSettled(jobs);
      if (!cancelled) {
        setCounts(next);
        setLoaded(true);
      }
    })().catch(() => {
      // চাঙ্ক লোড ব্যর্থ হলেও (অফলাইন, পুরোনো ক্যাশ) ড্যাশবোর্ড ভাঙবে না —
      // "সংখ্যা পাওয়া যায়নি" অবস্থাতেই থাকে, ভুয়া শূন্য দেখায় না।
      if (!cancelled) setLoaded(true);
    });

    return () => {
      cancelled = true;
    };
    // কার্ড-তালিকা পদ থেকেই আসে; পদ বদলালে আবার লোড
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role]);

  const meta: Record<TaskKind, { label: string; hint: string; Icon: typeof Users }> = {
    approvals: { label: t("অনুমোদন বাকি"), hint: t("সদস্য/সংগঠনের অনুরোধ"), Icon: ClipboardCheck },
    contact_reveal: { label: t("নম্বর দেখার অনুরোধ"), hint: t("অপেক্ষমাণ অনুরোধ"), Icon: PhoneCall },
    donor_phone: { label: t("দাতার নম্বর অনুরোধ"), hint: t("বাইরের অনুরোধ"), Icon: PhoneCall },
    dues_arrears: { label: t("চাঁদা বাকি সদস্য"), hint: t("এই বছর"), Icon: Users },
    my_dues: { label: t("আমার বকেয়া মাস"), hint: t("এই বছর"), Icon: Wallet },
  };

  const visible = cards.filter((c) => counts[c.kind] !== undefined);
  if (!cards.length) return null;

  return (
    <section aria-labelledby="today-tasks" className="mb-6 space-y-3">
      <h2 id="today-tasks" className="font-display text-lg font-bold text-ink">
        {t("আজকের কাজ")}
      </h2>
      {!loaded && <p role="status" className="text-sm text-ink-2">{en ? "Loading task counts…" : "কাজের সংখ্যা লোড হচ্ছে…"}</p>}
      {loaded && visible.length < cards.length && <p role="status" className="text-sm text-ink-2">{en ? "Some task counts are unavailable. Open the relevant page to check; missing counts do not mean zero." : "কিছু কাজের সংখ্যা পাওয়া যায়নি। সংশ্লিষ্ট পাতায় যাচাই করুন; সংখ্যা না থাকা মানে শূন্য নয়।"}</p>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => {
          const m = meta[c.kind];
          const n = counts[c.kind];
          return (
            <Card
              as={Link}
              key={c.kind}
              href={c.href}
              className="group flex min-h-[44px] items-center gap-3 p-4 transition-colors hover:border-brand-300"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-tint text-brand">
                <m.Icon className="h-5 w-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs text-ink-3">{m.label}</span>
                <span className="block font-display text-xl font-extrabold text-ink">
                  {n === undefined ? "—" : num(n, lang)}
                </span>
                <span className="block truncate text-xs text-ink-3">{m.hint}</span>
              </span>
              <ArrowRight className="h-4 w-4 text-ink-3 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Card>
          );
        })}
      </div>
    </section>
  );
}
