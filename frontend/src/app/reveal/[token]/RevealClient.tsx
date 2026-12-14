"use client";

// =============================================================
//  নম্বর দেখার পৃষ্ঠা — `/reveal/<token>`
//
//  অনুরোধ পাঠানোর সময় পাওয়া টোকেনটি দিয়েই কেউ এই পৃষ্ঠা খোলেন। নিয়ম তিনটি:
//    • অপেক্ষমাণ → "অনুমোদনের অপেক্ষায়", কোনো নম্বর নেই
//    • অনুমোদিত ও সময় বাকি → পুরো নম্বর + বাকি সময় (টা-কাউন্ট)
//    • সময় শেষ / প্রত্যাখ্যান → নম্বর নেই, অনুরোধ করতে বলা হয়
//
//  কোন নম্বর কখন দেখা গেল তা ডেটাবেসেই লগ হয় (`contact_reveal_events`)।
//  বাকি সময় ডেটাবেসই গণনা করে দেয় (server clock), তাই ব্যবহারকারীর ফোনের
//  ঘড়ি পিছিয়ে দিলেও সময় বাড়ে না।
// =============================================================

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, Loader2, Phone, ShieldAlert, XCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { telHref } from "@/lib/format";
import { useTr } from "@/lib/useLang";

type RevealRow = {
  full_name: string;
  blood_group: string | null;
  upazila: string | null;
  phone: string | null;
  status: "pending" | "approved" | "rejected";
  reveal_until: string | null;
  seconds_left: number;
};

type View = "loading" | "missing" | "pending" | "approved" | "expired" | "rejected";

function mmss(total: number): string {
  const m = Math.floor(total / 60);
  const s = total % 60;
  const bn = (n: number) => n.toLocaleString("bn-BD", { minimumIntegerDigits: 2 });
  return `${bn(m)}:${bn(s)}`;
}

export default function RevealClient({ token }: { token: string }) {
  const { t, en } = useTr();
  const supabase = createClient();

  const [row, setRow] = useState<RevealRow | null>(null);
  const [view, setView] = useState<View>("loading");
  const [left, setLeft] = useState(0);
  const [tick, setTick] = useState(0);

  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc("get_contact_reveal", { p_token: token });
    if (error) {
      setView("missing");
      return;
    }
    const first = Array.isArray(data) ? (data[0] as RevealRow | undefined) : undefined;
    if (!first) {
      setView("missing");
      return;
    }
    setRow(first);
    setLeft(first.seconds_left ?? 0);
    if (first.status === "pending") setView("pending");
    else if (first.status === "rejected") setView("rejected");
    else if ((first.seconds_left ?? 0) > 0) setView("approved");
    else setView("expired");
  }, [supabase, token]);

  useEffect(() => {
    load();
  }, [load]);

  // প্রতি সেকেন্ডে এক কমে; শূন্য হলে নিজেই "সময় শেষ" পর্দায়
  useEffect(() => {
    if (view !== "approved") return;
    const timer = window.setInterval(() => {
      setLeft((n) => {
        if (n <= 1) {
          window.clearInterval(timer);
          setView("expired");
          return 0;
        }
        return n - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [view]);

  // অপেক্ষমাণ অবস্থায় ২০ সেকেন্ড পর পর নিজে থেকেই দেখে নেয় অনুমোদন হয়েছে কি না
  useEffect(() => {
    if (view !== "pending") return;
    const timer = window.setInterval(() => {
      setTick((n) => n + 1);
    }, 20_000);
    return () => window.clearInterval(timer);
  }, [view]);

  useEffect(() => {
    if (tick > 0 && view === "pending") load();
  }, [tick, view, load]);

  const donor = row?.full_name || (en ? "the donor" : "দাতা");
  const blood = row?.blood_group;
  const place = row?.upazila;

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="mx-auto max-w-lg">
        {view === "loading" && (
          <p className="inline-flex items-center gap-2 text-ui text-ink-2">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            {t("দেখা হচ্ছে…")}
          </p>
        )}

        {view === "missing" && (
          <Card
            icon={<ShieldAlert className="h-6 w-6" aria-hidden="true" />}
            tone="warn"
            title={t("এই লিংকটি খুঁজে পাওয়া গেল না")}
          >
            <p className="text-ui leading-7 text-ink-2">
              {t("লিংকটি ভুল হতে পারে, অথবা অনুরোধটি মুছে ফেলা হয়েছে। তালিকা থেকে আবার অনুরোধ করতে পারেন।")}
            </p>
            <BackToList t={t} />
          </Card>
        )}

        {view === "pending" && (
          <Card
            icon={<Clock className="h-6 w-6" aria-hidden="true" />}
            tone="warn"
            title={t("অনুমোদনের অপেক্ষায়")}
          >
            <p className="text-ui leading-7 text-ink-2">
              {t("আপনার অনুরোধ পৌঁছেছে। আমাদের একজন ফোন করে যাচাই করে অনুমোদন দেবেন।")}
            </p>
            <p className="mt-2 text-ui-sm leading-6 text-ink-2">
              {en
                ? "This page checks for approval on its own — keep it open. Once approved, the number shows here for 3 minutes."
                : "এই পৃষ্ঠাটি নিজেই অনুমোদন দেখে নেয় — খোলা রাখুন। অনুমোদন পেলে এখানেই ৩ মিনিটের জন্য নম্বর দেখা যাবে।"}
            </p>
            <BackToList t={t} />
          </Card>
        )}

        {view === "approved" && row?.phone && (
          <Card
            icon={<CheckCircle2 className="h-6 w-6" aria-hidden="true" />}
            tone="ok"
            title={t("অনুমোদন হয়েছে")}
          >
            <p className="text-ui leading-7 text-ink-2">
              {t("দাতা")}: <strong className="text-ink">{row.full_name}</strong>
              {blood ? ` · ${blood}` : ""}
              {place ? ` · ${place}` : ""}
            </p>

            <p className="mt-2 rounded-lg bg-surface-2 px-3 py-2 text-ui-sm font-semibold text-ink">
              {en
                ? `The number stays visible for ${mmss(left)}.`
                : `নম্বরটি আর ${mmss(left)} দেখা যাবে।`}
            </p>

            <a
              href={telHref(row.phone)}
              className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-lg font-bold tracking-wide text-white hover:bg-brand-600"
              dir="ltr"
            >
              <Phone className="h-5 w-5" aria-hidden="true" />
              {row.phone}
            </a>

            <div
              className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-surface-2"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={180}
              aria-valuenow={left}
              aria-label={t("বাকি সময়")}
            >
              <div
                className="h-full rounded-full bg-brand transition-all duration-1000 ease-linear"
                style={{ width: `${Math.max(0, Math.min(100, (left / Math.max(left, 180)) * 100))}%` }}
              />
            </div>

            <p className="mt-3 text-caption leading-5 text-ink-3">
              {t("দাতাকে ফোন করার আগে নিজের পরিচয় দিন। ফোন নম্বরটি কোথাও প্রকাশ বা শেয়ার করবেন না।")}
            </p>
          </Card>
        )}

        {view === "expired" && (
          <Card
            icon={<Clock className="h-6 w-6" aria-hidden="true" />}
            tone="warn"
            title={t("নম্বর দেখার সময় শেষ")}
          >
            <p className="text-ui leading-7 text-ink-2">
              {en
                ? `The 3-minute window for ${donor} has closed. You can send a new request.`
                : `${donor}-এর নম্বর দেখার সময় শেষ হয়ে গেছে। নতুন করে অনুরোধ পাঠাতে পারেন।`}
            </p>
            <BackToList t={t} label={t("আবার অনুরোধ করুন")} />
          </Card>
        )}

        {view === "rejected" && (
          <Card
            icon={<XCircle className="h-6 w-6" aria-hidden="true" />}
            tone="bad"
            title={t("অনুরোধটি নেওয়া হয়নি")}
          >
            <p className="text-ui leading-7 text-ink-2">
              {t("যাচাইয়ের পর অনুরোধটি অনুমোদন করা হয়নি। জরুরি প্রয়োজনে আমাদের হটলাইনে ফোন করুন।")}
            </p>
            <BackToList t={t} />
          </Card>
        )}
      </div>
    </div>
  );
}

function Card({
  icon,
  tone,
  title,
  children,
}: {
  icon: React.ReactNode;
  tone: "ok" | "warn" | "bad";
  title: string;
  children: React.ReactNode;
}) {
  const toneClass =
    tone === "ok"
      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
      : tone === "bad"
        ? "bg-blood-50 text-blood dark:bg-blood-950 dark:text-blood-300"
        : "bg-accent-50 text-accent-700 dark:bg-accent-950 dark:text-accent-300";

  return (
    <section className="rounded-2xl border border-line bg-surface p-6 shadow-sm">
      <div className="flex items-center gap-3">
        <span className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${toneClass}`}>
          {icon}
        </span>
        <h1 className="text-title font-bold text-ink">{title}</h1>
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function BackToList({ t, label }: { t: (s: string) => string; label?: string }) {
  return (
    <Link
      href="/donors-roster"
      className="mt-4 inline-flex font-bold text-brand underline underline-offset-2"
    >
      {label ?? t("দাতা-তালিকায় ফিরে যান")}
    </Link>
  );
}
