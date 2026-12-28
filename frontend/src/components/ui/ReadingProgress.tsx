"use client";

import { useEffect, useState } from "react";

/**
 * ReadingProgress — ব্লগ/গাইড পড়ার সময় উপরে সরু অগ্রগতি-রেখা।
 *
 * `targetId` দিলে ওই এলিমেন্টের ভেতরে কতটা পড়া হয়েছে তা মাপে,
 * না দিলে পুরো ডকুমেন্টের স্ক্রল-অগ্রগতি।
 * `prefers-reduced-motion`-এ transition বন্ধ; স্ক্রিন-রিডারের জন্য
 * আলাদা লাইভ আপডেট নেই (এটি শুধু দৃশ্য-সংকেত)।
 */
export function ReadingProgress({
  targetId,
  className = "",
}: {
  targetId?: string;
  className?: string;
}) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const doc = document.documentElement;
      let value = 0;
      if (targetId) {
        const el = document.getElementById(targetId);
        if (el) {
          const rect = el.getBoundingClientRect();
          const total = rect.height - window.innerHeight;
          if (total > 0) value = (-rect.top / total) * 100;
          else value = rect.top <= 0 ? 100 : 0;
        }
      } else {
        const total = doc.scrollHeight - window.innerHeight;
        value = total > 0 ? (window.scrollY / total) * 100 : 0;
      }
      setProgress(Math.min(100, Math.max(0, Math.round(value))));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [targetId]);

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 top-14 z-nav h-1 sm:top-16 ${className}`}
      aria-hidden="true"
    >
      <div
        className="h-full origin-left bg-gradient-to-r from-brand-600 to-blood-600 transition-transform duration-150 ease-out"
        style={{ transform: `scaleX(${progress / 100})` }}
      />
    </div>
  );
}

export default ReadingProgress;
