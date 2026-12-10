"use client";

import { useEffect } from "react";
import { RefreshCw, ShieldAlert } from "lucide-react";
import { useTr } from "@/lib/useLang";

// অ্যাডমিন প্যানেলের ভেতরের এরর সীমানা — আগে ছিল না, তাই একটি মডিউল
// ব্যর্থ হলে পুরো সাইটের এরর পেজে চলে যেত এবং সাইডবার হারিয়ে যেত।
export default function AdminError({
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
    <div className="card p-8 sm:p-12">
      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-warning-50 text-warning-700 dark:bg-warning-500/15 dark:text-warning-300">
        <ShieldAlert className="h-6 w-6" aria-hidden="true" />
      </span>
      <h1 className="mt-4 font-display text-lg font-bold text-ink">
        {tx("এই মডিউল লোড করা যায়নি")}
      </h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-2">
        {tx(
          "সার্ভার থেকে তথ্য আসেনি। আবার চেষ্টা করুন; বারবার ব্যর্থ হলে কিছুক্ষণ পরে দেখুন। কোনো তথ্য পরিবর্তন হয়নি।",
        )}
      </p>
      <button type="button" onClick={reset} className="btn-primary mt-5 min-h-11">
        <RefreshCw className="h-4 w-4" aria-hidden="true" />
        {tx("আবার চেষ্টা করুন")}
      </button>
      {error.digest && (
        <p className="mt-4 text-[11px] text-ink-3">
          {tx("সমস্যার কোড")}: <span className="font-mono">{error.digest}</span>
        </p>
      )}
    </div>
  );
}
