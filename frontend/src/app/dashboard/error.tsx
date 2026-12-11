"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RefreshCw, TriangleAlert } from "lucide-react";
import { useTr } from "@/lib/useLang";

// =============================================================
// ড্যাশবোর্ডের ভেতরের এরর সীমানা।
//
// রুট `error.tsx` পুরো সাইটের শেল ব্যবহার করে — অর্থাৎ ড্যাশবোর্ডের
// ভেতরে কোনো সমস্যা হলে ব্যবহারকারী হঠাৎ পাবলিক সাইটে ছিটকে পড়তেন
// এবং নেভিগেশন হারিয়ে ফেলতেন। এখানে shell-এর ভেতরেই ত্রুটি দেখানো
// হয়, তাই সাইডবার/ট্যাব ঠিক থাকে এবং রিট্রাই করা যায়।
// =============================================================
export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t: tx } = useTr();

  useEffect(() => {
    // eslint-disable-next-line no-console
    console.error(error);
  }, [error]);

  return (
    <div className="card p-8 text-center sm:p-12">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blood-50 text-blood dark:bg-blood-950 dark:text-blood-300">
        <TriangleAlert className="h-6 w-6" aria-hidden="true" />
      </span>
      <h1 className="mt-4 font-display text-lg font-bold text-ink">
        {tx("কিছু একটা ভুল হয়েছে")}
      </h1>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-ink-2">
        {tx(
          "তথ্য আনা যায়নি। ইন্টারনেট সংযোগ ঠিক থাকলে আবার চেষ্টা করুন — আপনার কোনো তথ্য হারায়নি।",
        )}
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <button type="button" onClick={reset} className="btn-primary min-h-11">
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          {tx("আবার চেষ্টা করুন")}
        </button>
        <Link href="/dashboard" className="btn-outline min-h-11">
          {tx("ড্যাশবোর্ডে ফিরুন")}
        </Link>
      </div>
      {error.digest && (
        <p className="mt-4 text-[11px] text-ink-3">
          {tx("সমস্যার কোড")}: <span className="font-mono">{error.digest}</span>
        </p>
      )}
    </div>
  );
}
