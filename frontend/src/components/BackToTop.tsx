"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { scrollToPageTop } from "@/lib/motion";
import { shouldHideFloatingTools } from "@/lib/floating-routes";
import { useTr } from "@/lib/useLang";
import { AI_LAUNCHER_SLOT, floatingSlot, useCookieBannerVisible } from "@/components/ui/useCookieBanner";

// নিচের দিকে স্ক্রল করলে উপরে ওঠার বোতাম
export default function BackToTop() {
  const { t: tx } = useTr();
  const pathname = usePathname();
  const [show, setShow] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const next = window.scrollY > 500;
      setShow((current) => (current === next ? current : next));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  // Shanti AI-এর বাটন ভিত্তিতে বসে — Back-to-top তার ঠিক উপরে।
  // আগে `bottom-36` আর `lg:bottom-24` একই জায়গায় পড়ে বাটনটা ঢেকে দিত।
  const cookieBanner = useCookieBannerVisible();
  const launcherOffset = floatingSlot(AI_LAUNCHER_SLOT, cookieBanner);

  // Feeds/details have their own actions; do not cover them with a second
  // floating column on narrow screens.
  if (shouldHideFloatingTools(pathname)) return null;

  return (
    <button
      type="button"
      onClick={scrollToPageTop}
      aria-label={tx("উপরে যান")}
      aria-hidden={!show}
      tabIndex={show ? 0 : -1}
      className={`fixed right-6 z-floating flex h-12 w-12 items-center justify-center rounded-full bg-brand-600 text-white shadow-float transition-[opacity,transform,background-color] duration-300 ease-out-expo hover:bg-brand-700 ${launcherOffset} ${
        show
          ? "pointer-events-auto translate-y-0 opacity-100"
          : "pointer-events-none translate-y-3 opacity-0"
      }`}
    >
      <svg
        className="h-5 w-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        viewBox="0 0 24 24"
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 19V5M5 12l7-7 7 7" />
      </svg>
    </button>
  );
}
