"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { prefersReducedMotion } from "@/lib/motion";

// স্ক্রল করলে ধীরে ধীরে দৃশ্যমান হওয়া (scroll reveal) — animation এর জন্য
// variant: fade-up (default) · fade · scale — সবগুলো prefers-reduced-motion সমর্থন করে।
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
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (prefersReducedMotion() || !("IntersectionObserver" in window)) {
      setVisible(true);
      return;
    }

    let frame = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        // Commit the reveal at the start of a paint frame so layout and paint
        // are not mixed inside the observer callback.
        frame = requestAnimationFrame(() => setVisible(true));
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

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? "none" : hiddenTransform,
        transition: `opacity 600ms cubic-bezier(0.22,1,0.36,1) ${delay}ms, transform 600ms cubic-bezier(0.22,1,0.36,1) ${delay}ms`,
      }}
    >
      {children}
    </div>
  );
}
