"use client";

import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";
import { useTr } from "@/lib/useLang";

/**
 * OfflineBanner — নেট না থাকলে সহজ বাংলায় বার্তা + "আবার চেষ্টা করুন"
 * (PLAN-2026-12-31 Phase 4)।
 *
 * ধীর নেটের দেশে মানুষ spinner দেখে বসে থাকেন। এই বার্তা বলে দেয় সমস্যা
 * ইন্টারনেটে, আর বোতাম চাপলেই পেজ আবার লোড হয়। অনলাইনে থাকলে কিছুই
 * দেখায় না (null) — প্রথম রেন্ডারে ভুল দেখানো এড়াতে অবস্থা effect-এ পড়া হয়।
 */
export default function OfflineBanner() {
  const { t: tx } = useTr();
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const sync = () => setOffline(!navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      role="alert"
      className="pointer-events-none fixed inset-x-3 top-3 z-toast flex justify-center"
    >
      <div className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 shadow-float">
        <WifiOff className="h-5 w-5 shrink-0 text-blood" aria-hidden="true" />
        <p className="min-w-0 flex-1 text-sm font-semibold leading-snug text-ink">
          {tx(
            "ইন্টারনেট নেই — পেজ লোড নাও হতে পারে। সংযোগ দেখে আবার চেষ্টা করুন।",
          )}
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="btn-primary btn-sm shrink-0"
        >
          {tx("আবার চেষ্টা করুন")}
        </button>
      </div>
    </div>
  );
}
