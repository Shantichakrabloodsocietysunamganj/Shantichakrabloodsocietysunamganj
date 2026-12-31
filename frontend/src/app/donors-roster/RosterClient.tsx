"use client";

// =============================================================
//  ক্যাম্পেইনের দাতা-তালিকা (কাগজের খাতার বদলে) — সবার জন্য খোলা।
//
//  প্রতিষ্ঠাতার সিদ্ধান্ত (২০২৬-১২-১২):
//    • তালিকায় নাম, গ্রুপ, এলাকা আর **আধা-ঢাকা নম্বর** (`017•••••78`) থাকবে।
//    • পুরো নম্বর চাইতে হবে — "নম্বর চাই" চেপে নিজের নাম ও নম্বর দিয়ে
//      অনুরোধ পাঠাবে।
//    • অনুমোদনের পর ৩ মিনিট দেখা যাবে (একই লিংকে)।
//
//  তাই এখানে কোনো অবস্থাতেই পুরো নম্বর আসে না — ডেটাবেসের ভিউ-টাই
//  `phone_masked` ফেরত দেয়, browser-এ পূর্ণ নম্বর পৌঁছায় না।
// =============================================================

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Loader2, Phone, Search, ShieldCheck, X } from "lucide-react";
import { BLOOD_GROUPS } from "@/data/constants";
import { num } from "@/lib/format";
import { useTr } from "@/lib/useLang";
import Reveal from "@/components/Reveal";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { FormField, Select } from "@/components/ui/FormField";
import { SearchField } from "@/components/ui/SearchField";
import { Callout } from "@/components/ui/Callout";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import BloodGroupBadge from "@/components/BloodGroupBadge";

type Row = {
  id: string;
  campaign_id: string | null;
  full_name: string;
  blood_group: string | null;
  upazila: string | null;
  phone_masked: string | null;
  created_at: string;
};

const STORE_KEY = "scr_reveal_tokens";

type SavedToken = { token: string; name: string; donor: string; at: string };

function readSaved(): SavedToken[] {
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.slice(0, 20) : [];
  } catch {
    return [];
  }
}

function saveToken(entry: SavedToken) {
  try {
    const list = [entry, ...readSaved()].slice(0, 20);
    window.localStorage.setItem(STORE_KEY, JSON.stringify(list));
  } catch {
    /* ব্যক্তিগত মোডে localStorage বন্ধ থাকতে পারে — লিংকটা পর্দায় দেখানো হচ্ছে */
  }
}

export default function RosterClient({
  campaignId,
}: {
  campaignId: string | null;
}) {
  const { t, en } = useTr();
  // Supabase ক্লায়েন্ট চাহিদা-অনুযায়ী লোড হয় — প্রথম বান্ডল হালকা থাকে।
  const getClient = useMemo(
    () => async () => {
      const { createClient } = await import("@/lib/supabase/client");
      return createClient();
    },
    [],
  );

  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [group, setGroup] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const [ask, setAsk] = useState<Row | null>(null);
  const [saved, setSaved] = useState<SavedToken[]>([]);

  const PAGE = 20;

  useEffect(() => {
    setSaved(readSaved());
  }, []);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setFailed(false);

    const run = async () => {
      const supabase = await getClient();
      let q = supabase
        .from("public_campaign_donors")
        .select(
          "id, campaign_id, full_name, blood_group, upazila, phone_masked, created_at",
        )
        .order("created_at", { ascending: false })
        .limit(200);

      if (campaignId) q = q.eq("campaign_id", campaignId);

      q.then(({ data, error }) => {
        if (!alive) return;
        if (error) {
          setFailed(true);
          setRows([]);
        } else {
          setRows((data as Row[]) ?? []);
        }
        setLoading(false);
      });
    };

    void run();

    return () => {
      alive = false;
    };
  }, [getClient, campaignId]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (group && r.blood_group !== group) return false;
      if (!needle) return true;
      return (
        r.full_name.toLowerCase().includes(needle) ||
        (r.upazila ?? "").toLowerCase().includes(needle)
      );
    });
  }, [rows, group, query]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE));
  const pageRows = filtered.slice((page - 1) * PAGE, page * PAGE);

  const onSent = useCallback((token: string, donor: string, name: string) => {
    const entry = { token, donor, name, at: new Date().toISOString() };
    saveToken(entry);
    setSaved(readSaved());
    setAsk(null);
  }, []);

  return (
    <div className="container-page py-8 sm:py-12">
      <header className="max-w-3xl">
        <span className="eyebrow">{t("দাতা-তালিকা")}</span>
        <h1 className="page-title mt-3">{t("ক্যাম্পেইনে যাঁরা রক্তদানে আগ্রহী")}</h1>
        <p className="mt-3 text-base leading-7 text-ink-2">
          {t(
            "এই তালিকা কাগজের খাতার বদলে — ক্যাম্পেইনে যাঁদের নাম তোলা হয়েছে। নম্বর আধা ঢাকা থাকে; প্রয়োজন হলে অনুরোধ দিলে আমাদের একজন ফোন করে যাচাই করে নম্বরটি খুলে দেন।",
          )}
        </p>
      </header>

      {saved.length > 0 && (
        <Reveal className="mt-6">
          <Card aria-labelledby="saved-requests">
            <CardHeader title={t("আপনার পাঠানো অনুরোধ")} />
            <CardBody>
              <ul className="mt-2 space-y-1 text-ui-sm">
                {saved.slice(0, 3).map((s) => (
                  <li key={s.token}>
                    <Link
                      href={`/reveal/${s.token}`}
                      className="font-semibold text-brand underline underline-offset-2"
                    >
                      {s.donor}
                    </Link>
                    <span className="ml-2 text-ink-3">
                      {t("অবস্থা দেখতে চাপুন")}
                    </span>
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>
        </Reveal>
      )}

      <Reveal className="mt-6">
        <Card>
          <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <FormField label={t("নাম বা এলাকা")} htmlFor="roster-search">
              <SearchField
                id="roster-search"
                className="flex-1"
                placeholder={t("নাম বা এলাকা দিয়ে খুঁজুন")}
                ariaLabel={t("নাম বা এলাকা")}
                value={query}
                onChange={(value) => {
                  setQuery(value);
                  setPage(1);
                }}
              />
            </FormField>
            <FormField label={t("রক্তের গ্রুপ")} htmlFor="roster-group">
              <Select
                id="roster-group"
                className="w-full sm:w-44"
                value={group}
                onChange={(e) => {
                  setGroup(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">{t("সব গ্রুপ")}</option>
                {BLOOD_GROUPS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </Select>
            </FormField>
          </CardBody>
        </Card>
      </Reveal>
      {campaignId && (
        <p className="mt-3 text-caption text-ink-2">
          {t("শুধু এই ক্যাম্পেইনের তালিকা দেখছেন।")}{" "}
          <Link
            href="/donors-roster"
            className="font-bold text-brand underline"
          >
            {t("সবার তালিকা")}
          </Link>
        </p>
      )}

      <div className="mt-5">
        {loading ? (
          <RosterSkeleton />
        ) : failed ? (
          <Callout tone="warning" title={t("তালিকা এখন দেখা যাচ্ছে না")}>
            {t("একটু পরে আবার চেষ্টা করুন।")}
          </Callout>
        ) : pageRows.length === 0 ? (
          <EmptyState
            icon={<Search className="h-5 w-5" aria-hidden="true" />}
            title={t("এই শর্তে কোনো নাম পাওয়া যায়নি।")}
          />
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {pageRows.map((r) => (
              <li
                key={r.id}
                className="flex min-h-[8.25rem] flex-col rounded-2xl border border-line bg-surface p-4 shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="break-words font-bold text-ink">{r.full_name}</p>
                    <p className="mt-0.5 text-caption text-ink-2">
                      {[r.upazila].filter(Boolean).join(" · ") ||
                        t("এলাকা লেখা নেই")}
                    </p>
                  </div>
                  {r.blood_group && (
                    <BloodGroupBadge group={r.blood_group} />
                  )}
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3">
                  <span className="inline-flex items-center gap-1.5 font-mono text-ui-sm text-ink-2">
                    <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                    {r.phone_masked ?? "—"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAsk(r)}
                    className="btn-primary min-h-12 shrink-0 px-4 text-sm"
                  >
                    {t("নম্বর চাই")}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {pageCount > 1 && (
        <nav
          className="mt-6 flex items-center justify-center gap-3"
          aria-label={t("পৃষ্ঠা")}
        >
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="btn-outline min-h-12 px-4 text-sm disabled:opacity-40"
          >
            {t("আগের")}
          </button>
          <span className="text-ui-sm text-ink-2">
            {num(page)} / {num(pageCount)}
          </span>
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
            disabled={page === pageCount}
            className="btn-outline min-h-12 px-4 text-sm disabled:opacity-40"
          >
            {t("পরের")}
          </button>
        </nav>
      )}

      <Reveal className="mt-8">
        <Callout tone="info">
          {en
            ? "Numbers are never shown on this page. After approval you get the full number for 3 minutes on your own link."
            : "এই পৃষ্ঠায় কখনোই পুরো নম্বর দেখানো হয় না। অনুমোদনের পর আপনার নিজের লিংকে ৩ মিনিটের জন্য পুরো নম্বর পাওয়া যায়।"}
        </Callout>
      </Reveal>

      {ask && (
        <AskDialog row={ask} onClose={() => setAsk(null)} onSent={onSent} />
      )}
    </div>
  );
}

function RosterSkeleton() {
  const { t } = useTr();
  return (
    <div
      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
      role="status"
      aria-label={t("তালিকা আসছে…")}
    >
      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={index}
          className="flex h-[8.25rem] flex-col rounded-2xl border border-line bg-surface p-4 shadow-xs"
          aria-hidden="true"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-1/2" />
            </div>
            <Skeleton className="h-11 w-11 rounded-full" />
          </div>
          <div className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-3">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-12 w-24 rounded-xl" />
          </div>
        </div>
      ))}
      <span className="sr-only">{t("তালিকা আসছে…")}</span>
    </div>
  );
}

function AskDialog({
  row,
  onClose,
  onSent,
}: {
  row: Row;
  onClose: () => void;
  onSent: (token: string, donor: string, name: string) => void;
}) {
  const { t } = useTr();
  // Supabase ক্লায়েন্ট চাহিদা-অনুযায়ী লোড হয় — প্রথম বান্ডল হালকা থাকে।
  const getClient = useMemo(
    () => async () => {
      const { createClient } = await import("@/lib/supabase/client");
      return createClient();
    },
    [],
  );
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [token, setToken] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const cleanPhone = phone.replace(/[^0-9+]/g, "");
    if (name.trim().length < 2) {
      setError(t("নিজের নাম লিখুন।"));
      return;
    }
    if (cleanPhone.replace(/\D/g, "").length < 6) {
      setError(t("সঠিক ফোন নম্বর লিখুন।"));
      return;
    }

    setBusy(true);
    const supabase = await getClient();
    const { data, error: err } = await supabase.rpc("request_contact_reveal", {
      p_campaign_donor_id: row.id,
      p_name: name.trim(),
      p_phone: phone.trim(),
      p_reason: reason.trim() || null,
    });
    setBusy(false);

    if (err) {
      setError(
        err.message.includes("Too many requests")
          ? t("আপনার নম্বর থেকে অনেকবার অনুরোধ গেছে। এক ঘণ্টা পরে আবার চেষ্টা করুন।")
          : t("অনুরোধ পাঠানো যায়নি। আবার চেষ্টা করুন।"),
      );
      return;
    }
    const returned = String(data ?? "");
    if (!returned) {
      setError(t("অনুরোধ পাঠানো যায়নি। আবার চেষ্টা করুন।"));
      return;
    }
    setToken(returned);
    onSent(returned, row.full_name, name.trim());
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ask-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center"
    >
      <div className="w-full max-w-md rounded-2xl bg-surface p-5 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <h2 id="ask-title" className="text-title-sm font-bold text-ink">
            {t("নম্বর চাওয়ার অনুরোধ")}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("বন্ধ করুন")}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-ink-3 hover:text-ink"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {token ? (
          <div className="mt-3 space-y-3">
            <p className="text-ui leading-7 text-ink-2">
              {t(
                "অনুরোধ পাঠানো হয়েছে। আমাদের একজন ফোন করে যাচাই করে অনুমোদন দেবেন।",
              )}
            </p>
            <p className="text-ui-sm leading-6 text-ink-2">
              {t("অনুমোদনের পর নম্বর দেখতে এই লিংকটি খুলুন (৩ মিনিট দেখা যাবে):")}
            </p>
            <Link
              href={`/reveal/${token}`}
              className="block break-all rounded-xl border border-line bg-surface-2 p-3 text-ui-sm font-semibold text-brand underline"
            >
              /reveal/{token}
            </Link>
            <button
              type="button"
              onClick={onClose}
              className="btn-primary min-h-12 w-full"
            >
              {t("বুঝেছি")}
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-3 space-y-3">
            <p className="text-ui-sm leading-6 text-ink-2">
              {t("দাতা")}: <strong className="text-ink">{row.full_name}</strong>
            </p>

            <label className="block">
              <span className="text-ui-sm font-semibold text-ink">
                {t("আপনার নাম")}
              </span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                minLength={2}
                maxLength={80}
                className="mt-1 min-h-12 w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-base text-ink outline-none focus:border-brand"
              />
            </label>

            <label className="block">
              <span className="text-ui-sm font-semibold text-ink">
                {t("আপনার ফোন নম্বর")}
              </span>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                inputMode="tel"
                placeholder="01XXXXXXXXX"
                dir="ltr"
                className="mt-1 min-h-12 w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-base text-ink outline-none focus:border-brand"
              />
            </label>

            <label className="block">
              <span className="text-ui-sm font-semibold text-ink">
                {t("কেন দরকার (ঐচ্ছিক)")}
              </span>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                maxLength={300}
                rows={2}
                className="mt-1 min-h-12 w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-base text-ink outline-none focus:border-brand"
              />
            </label>

            {error && (
              <p
                role="alert"
                className="rounded-lg bg-blood-50 px-3 py-2 text-ui-sm text-blood dark:bg-blood-950 dark:text-blood-300"
              >
                {error}
              </p>
            )}

            <p className="text-caption leading-5 text-ink-3">
              {t(
                "আমাদের একজন ফোন করে যাচাই করবেন; অনুমোদনের পর ৩ মিনিটের জন্য নম্বরটি দেখা যাবে।",
              )}
            </p>

            <button
              type="submit"
              disabled={busy}
              className="btn-primary min-h-12 w-full justify-center gap-2 disabled:opacity-60"
            >
              {busy && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              {t("অনুরোধ পাঠান")}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
