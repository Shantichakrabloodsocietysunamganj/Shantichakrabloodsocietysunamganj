"use client";

import { useEffect, useRef, type RefObject } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * useFocusTrap — খোলা ডায়ালগের ভেতরে কিবোর্ড আটকে রাখে।
 *
 * কেন দরকার: `aria-modal="true"` শুধু ঘোষণা করে, ঠেকায় না। সত্যিকারের আটক
 * ছাড়া Tab চাপলে ফোকাস পেছনের পেজে চলে যায় — ব্যবহারকারী দেখতে পান না
 * কোথায় আছেন, আর মোবাইল স্ক্রিন-রিডারে ডায়ালগের বাইরের লিংকে ঢুকে যান।
 *
 * যা করে:
 *   ১. খোলার সময় ভেতরের প্রথম জিনিসে ফোকাস দেয়
 *   ২. Tab/Shift+Tab শেষ থেকে শুরুতে (আর উল্টো) ঘুরিয়ে দেয়
 *   ৩. বন্ধ হলে যে এলিমেন্টে ফোকাস ছিল, সেখানেই ফিরিয়ে দেয়
 *   ৪. Escape চাপলে `onEscape` ডাকে
 *
 * `active` মিথ্যা হলে কিছুই করে না (ডায়ালগ বন্ধ)। `initialFocus` দিলে
 * প্রথম জিনিসের বদলে ওটাতে ফোকাস যায় (যেমন সার্চ ইনপুট)।
 *
 * hooks/useFocusTrap.ts এখান থেকে সরাসরি re-export করে, যাতে অন্য কোডে
 * import পথ না ভাঙে।
 */
export function useFocusTrap({
  active,
  onEscape,
  containerRef,
  initialFocus,
}: {
  active: boolean;
  onEscape: () => void;
  containerRef: RefObject<HTMLElement | null>;
  initialFocus?: RefObject<HTMLElement | null>;
}) {
  const restoreTo = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!active) return;

    restoreTo.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const focusables = () => {
      const panel = containerRef.current;
      if (!panel) return [];
      return Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        // offsetParent === null means hidden (display:none, or inside a closed <details>)
        (el) => el.offsetParent !== null,
      );
    };

    const first = initialFocus?.current ?? focusables()[0] ?? containerRef.current;
    first?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onEscape();
        return;
      }
      if (e.key !== "Tab") return;
      const items = focusables();
      if (items.length === 0) {
        e.preventDefault();
        containerRef.current?.focus({ preventScroll: true });
        return;
      }
      const firstEl = items[0];
      const lastEl = items[items.length - 1];
      const activeEl = document.activeElement as HTMLElement | null;
      const outside = !containerRef.current?.contains(activeEl);
      if (e.shiftKey && (activeEl === firstEl || outside)) {
        e.preventDefault();
        lastEl.focus();
      } else if (!e.shiftKey && (activeEl === lastEl || outside)) {
        e.preventDefault();
        firstEl.focus();
      }
    };

    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      restoreTo.current?.focus?.({ preventScroll: true });
    };
  }, [active, onEscape, containerRef, initialFocus]);
}
