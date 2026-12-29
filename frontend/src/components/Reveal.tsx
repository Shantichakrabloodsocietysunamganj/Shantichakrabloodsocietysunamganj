"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { prefersReducedMotion } from "@/lib/motion";

// স্ক্রল করলে ধীরে ধীরে দৃশ্যমান হওয়া (scroll reveal) — animation এর জন্য
// variant: fade-up (default) · fade · scale — সবগুলো prefers-reduced-motion সমর্থন করে।
//
// ⚠️ কেন প্রথম স্ক্রিনে অ্যানিমেশন বন্ধ: আগে সার্ভার-রেন্ডার করা HTML-এও
// `opacity: 0` থাকত, ফলে প্রথম পর্দার বড় ব্লকটি *হাইড্রেশনের পরে* আঁকা হতো —
// ধীর মোবাইলে সেটাই LCP হয়ে দাঁড়াত (মাপা: `/blog`-এ ৪.১ সেকেন্ড)। JS না
// চললে কনটেন্টই দেখা যেত না। এখন কনটেন্ট সর্বদা দৃশ্যমান এসএসআর-এ যায়;
// কেবল *স্ক্রিনের নিচের* ব্লকগুলো মাউন্টের পরে লুকিয়ে স্ক্রলে প্রকাশ পায়।
export default function Reveal({
  children,
  delay = 0,
  variant = "fade-up",
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  variant?: "fade-up" | "fade" | "scale";
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // "ssr" → দৃশ্যমান ও অ্যানিমেশনহীন; "hidden" → স্ক্রিনের নিচে অপেক্ষারত;
  // "shown" → স্ক্রলে প্রকাশ পাওয়া।
  const [state, setState] = useState<"ssr" | "hidden" | "shown">("ssr");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (prefersReducedMotion() || !("IntersectionObserver" in window)) return;

    // প্রথম পর্দায় (বা তার একটু নিচে) থাকা ব্লক অ্যানিমেশন ছাড়াই দৃশ্যমান থাকবে।
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92) return;

    setState("hidden");

    let frame = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        // Commit the reveal at the start of a paint frame so layout and paint
        // are not mixed inside the observer callback.
        frame = requestAnimationFrame(() => setState("shown"));
        observer.unobserve(el);
      },
      { threshold: 0.08, rootMargin: "0px 0px -6% 0px" },
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  const hiddenTransform =
    variant === "scale" ? "scale(0.97)" : variant === "fade-up" ? "translate3d(0, 22px, 0)" : "none";
  const hidden = state === "hidden";

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: hidden ? 0 : 1,
        transform: hidden ? hiddenTransform : "none",
        // SSR অবস্থায় transition থাকলে লোডের মুহূর্তেই একটি অকারণ অ্যানিমেশন শুরু হতো।
        transition: state === "ssr"
          ? undefined
          : `opacity 600ms cubic-bezier(0.22,1,0.36,1) ${delay}ms, transform 600ms cubic-bezier(0.22,1,0.36,1) ${delay}ms`,
      }}
    >
      {children}
    </div>
  );
}
