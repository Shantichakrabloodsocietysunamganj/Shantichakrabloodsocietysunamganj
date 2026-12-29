"use client";

import { useEffect, useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { certificateCheck } from "@/lib/certificateCheck";
import { absoluteUrl } from "@/lib/site-url";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { site } from "@/data/site";
import { useTr } from "@/lib/useLang";
import Reveal from "@/components/Reveal";
import { Callout } from "@/components/ui/Callout";
import { fmtDate } from "@/lib/format";

export default function CertificatePage() {
  const { t: tx, lang } = useTr();
  // Supabase ক্লায়েন্ট চাহিদা-অনুযায়ী লোড হয় — সনদ পাতা আগে দেখা যায়।
  const getClient = useMemo(
    () => async () => {
      const { createClient } = await import("@/lib/supabase/client");
      return createClient();
    },
    [],
  );
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [donor, setDonor] = useState<any>(null);
  const [code, setCode] = useState("");
  const [scan, setScan] = useState("");
  const [count, setCount] = useState(0);
  const [units, setUnits] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setReady(false);
    const check = new URLSearchParams(window.location.search).get("check") ?? "";
    setScan(check);
    setLoadError(false);
    (async () => {
      try {
        const supabase = await getClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (!user && (!authError || authError.name === "AuthSessionMissingError")) {
          router.replace("/login?next=" + encodeURIComponent("/certificate" + (/^[a-f0-9]{64}$/.test(check) ? `?check=${check}` : "")));
          return;
        }
        if (authError) throw authError;
        if (!user) throw new Error("Missing user");
        const { data: d, error: donorError } = await supabase
          .from("donors")
          .select("id, user_id, full_name, blood_group, district, upazila, deleted_at")
          .eq("user_id", user.id)
          .is("deleted_at", null)
          .maybeSingle();
        if (donorError) throw donorError;
        let nextCount = 0;
        let nextUnits = 0;
        if (d) {
          const { data: dons, error: donationsError } = await supabase
            .from("donations").select("units").eq("donor_id", d.id);
          if (donationsError) throw donationsError;
          const list = dons ?? [];
          nextCount = list.length;
          nextUnits = list.reduce((sum: number, row: { units: number | null }) => sum + (row.units ?? 0), 0);
        }
        const digest = d && nextCount ? await certificateCheck(d, nextCount, nextUnits) : "";
        if (!cancelled) {
          setCode(digest);
          setDonor(d);
          setCount(nextCount);
          setUnits(nextUnits);
        }
      } catch {
        if (!cancelled) setLoadError(true);
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => { cancelled = true; };
  }, [getClient, router, attempt]);

  if (!ready)
    return (
      <div className="container-page py-20 text-center text-ink-3">
        {tx("লোড হচ্ছে…")}
      </div>
    );
  if (loadError)
    return (
      <div className="container-page py-20 text-center" role="alert">
        <Reveal>
          <Callout
            tone="warning"
            title={
              lang === "en"
                ? "Certificate information could not be loaded"
                : "সনদের তথ্য লোড করা যায়নি"
            }
            action={
              <button type="button" className="btn-primary min-h-11" onClick={() => setAttempt((n) => n + 1)}>
                {lang === "en" ? "Try again" : "আবার চেষ্টা করুন"}
              </button>
            }
          >
            {lang === "en" ? "Check your connection or permissions." : "ইন্টারনেট সংযোগ বা অনুমতি যাচাই করুন।"}
          </Callout>
        </Reveal>
      </div>
    );
  if (!donor)
    return (
      <div className="container-page py-20 text-center">
        <Reveal>
          <Callout
            tone="brand"
            title={tx("সার্টিফিকেটের জন্য রক্তদাতা হিসেবে নিবন্ধন করুন।")}
            action={
              <Link href="/become-donor" className="btn-primary">
                {tx("রক্তদাতা হোন")}
              </Link>
            }
          />
        </Reveal>
      </div>
    );

  if (!count || units <= 0) return (
    <div className="container-page py-16 text-center">
      <Reveal>
        <Callout
          tone="warning"
          title={lang === "en" ? "No recorded donations yet" : "এখনও রক্তদানের ইতিহাস নথিভুক্ত হয়নি"}
          action={
            <Link href="/contact" className="btn-primary">
              {lang === "en" ? "Contact us" : "যোগাযোগ করুন"}
            </Link>
          }
        >
          {lang === "en" ? "A last donation date alone cannot confirm units donated. Contact the society to verify your history before printing a certificate." : "শুধু শেষ রক্তদানের তারিখ থেকে ইউনিট নিশ্চিত করা যায় না। সনদের জন্য সংগঠনের সঙ্গে যোগাযোগ করে রক্তদানের ইতিহাস যাচাই করান।"}
        </Callout>
      </Reveal>
    </div>
  );

  return (
    <div className="container-page py-10">
      {scan && (
        <Reveal className="mb-4 print:hidden">
          <Callout
            tone={scan === code ? "success" : "warning"}
            title={
              scan === code
                ? lang === "en"
                  ? "Code matches"
                  : "কোড মেলে গেছে"
                : lang === "en"
                  ? "Code mismatch"
                  : "কোড মেলেনি"
            }
          >
            {scan === code
              ? lang === "en"
                ? "Code matches your current record. Compare the printed details below."
                : "কোডটি আপনার বর্তমান রেকর্ডের সঙ্গে মিলে গেছে। ছাপানো তথ্য নিচের সঙ্গে মিলিয়ে নিন।"
              : lang === "en"
                ? "Code mismatch. This account or record may differ. Contact the society."
                : "কোড মেলেনি। অ্যাকাউন্ট বা রেকর্ড ভিন্ন হতে পারে। সংগঠনের সঙ্গে যোগাযোগ করুন।"}
          </Callout>
        </Reveal>
      )}
      <div className="mb-4 flex flex-wrap justify-end gap-2 print:hidden">
        <Link href="/dashboard" className="btn-outline btn-sm text-xs">
          {tx("← ড্যাশবোর্ড")}
        </Link>
        <button
          onClick={() => window.print()}
          className="btn-primary btn-sm ml-2 text-xs"
        >
          {tx("সার্টিফিকেট ডাউনলোড/প্রিন্ট")}
        </button>
      </div>

      <div className="mx-auto max-w-3xl">
        <div className="relative overflow-hidden rounded-2xl border-4 border-double border-brand-600 bg-surface p-4 sm:p-10 text-center">
          <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-tint" />
          <div className="pointer-events-none absolute -bottom-10 -left-10 h-40 w-40 rounded-full bg-blood-50 dark:bg-blood-950" />

          <div className="relative">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand">
              {tx(site.name)}
            </p>
            <div className="mx-auto my-4 h-px w-24 bg-brand-300" />
            <h1 className="text-3xl font-bold text-brand">
              {tx("সম্মাননা সনদ")}
            </h1>
            <p className="mt-1 text-sm text-ink-2">
              Certificate of Appreciation
            </p>

            <p className="mt-8 text-sm text-ink-2">
              {tx("এই সনদ প্রদান করা হলো")}
            </p>
            <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-ink">
              {donor.full_name}
            </h2>
            <p className="mt-1 text-sm text-ink-2">
              {tx("রক্তের গ্রুপ")}{" "}
              <span className="font-semibold text-ink">
                {donor.blood_group}
              </span>{" "}
              • {donor.district}, {donor.upazila}
            </p>

            <p className="mx-auto mt-6 max-w-md text-sm leading-relaxed text-ink-2">
              {tx("মানবিক সেবায় অবদান রাখায় ও নিস্বার্থভাবে")}{" "}
              <span className="font-bold text-blood">
                {units} {tx("ইউনিট")}
              </span>{" "}
              {tx(
                "রক্ত দান করার জন্য শান্তিচক্র ব্লাড সোসাইটি তাঁকে গভীর কৃতজ্ঞতা জানায়। প্রতিটি ফোঁটা রক্ত একটি বাঁচানো জীবন।",
              )}
            </p>

            <div className="mx-auto mt-8 grid max-w-md grid-cols-2 gap-4 text-center">
              <div className="rounded-xl bg-surface-2 p-3">
                <p className="text-2xl font-bold text-brand">
                  {count}
                </p>
                <p className="text-xs text-ink-3">{tx("মোট রক্তদান")}</p>
              </div>
              <div className="rounded-xl bg-surface-2 p-3">
                <p className="text-2xl font-bold text-blood">
                  {units}
                </p>
                <p className="text-xs text-ink-3">{tx("মোট ইউনিট")}</p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-[1fr_auto_1fr] items-end gap-2">
              <div className="text-left">
                <div className="h-12 w-full max-w-32 border-b border-ink/30" />
                <p className="mt-1 text-xs text-ink-3">
                  {tx("সভাপতি,")} {tx(site.shortName)}
                </p>
              </div>
              <QRCodeSVG title={lang === "en" ? "Compare certificate" : "সনদ মিলিয়ে দেখুন"} value={absoluteUrl(`/certificate?check=${code}`)} size={124} level="M" marginSize={4} />
              <div className="text-right">
                <div className="h-12 w-full max-w-32 border-b border-ink/30" />
                <p className="mt-1 text-xs text-ink-3">
                  {tx("সাধারণ সম্পাদক")}
                </p>
              </div>
            </div>

            <p className="mt-3 text-xs text-ink-2">{lang === "en" ? "Scan and sign in as the donor to compare current records. Not a digital signature." : "বর্তমান তথ্য মেলাতে স্ক্যান করে দাতার অ্যাকাউন্টে লগইন করুন। এটি ডিজিটাল স্বাক্ষর নয়।"}</p>
            <p className="mt-6 text-xs text-ink-3">
              {tx("প্রদানের তারিখ:")} {fmtDate(new Date(), lang)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
