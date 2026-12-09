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
  /**
   * কলেয়ারের হাত-বদল এড়ানোর কৌশল: `onClose={() => setOpen(false)}`-এর মতো
   * ইনলাইন ফাংশন প্রতি রেন্ডারেই নতুন। যদি সেটা ডিপেন্ডেন্সিতে থাকে, ইফেক্টটা
   * বারবার ভাঙে-বসে এবং **প্রতিবার ফোকাস আবার প্রথম ইনপুটে লাফিয়ে যায়** —
   * ব্যবহারকারীর টাইপ করার মাঝখানেও। তাই কোনো ফাংশন সরাসরি ডিপেন্ডেন্সিতে
   * রাখা হয় না; রেফে রাখা হয়, আর ইফেক্ট শুধু `active`-এ চলে।
   */
  const escapeRef = useRef(onEscape);
  escapeRef.current = onEscape;
  const initialRef = useRef(initialFocus);
  initialRef.current = initialFocus;
  const panelRef = useRef(containerRef);
  panelRef.current = containerRef;
  /** ডায়ালগ এখন খোলা কি না — effects-এ ঘটনার ধারাবাহিকতা বুঝতে */
  const openRef = useRef(false);

  // খোলা ↔ বন্ধ: শুধু তখনই ফোকাস নিই/ফেরাই, মাঝের রেন্ডারে নয়
  useEffect(() => {
    if (!active) {
      if (openRef.current) {
        openRef.current = false;
        restoreTo.current?.focus?.({ preventScroll: true });
      }
      return;
    }
    if (openRef.current) return; // already open — a re-render must not touch focus
    openRef.current = true;

    restoreTo.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const focusables = () => {
      const panel = panelRef.current.current;
      if (!panel) return [];
      return Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        // offsetParent === null means hidden (display:none, or inside a closed <details>)
        (el) => el.offsetParent !== null,
      );
    };

    const first = initialRef.current?.current ?? focusables()[0] ?? panelRef.current.current;
    first?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        escapeRef.current();
        return;
      }
      if (e.key !== "Tab") return;
      const items = focusables();
      if (items.length === 0) {
        e.preventDefault();
        panelRef.current.current?.focus({ preventScroll: true });
        return;
      }
      const firstEl = items[0];
      const lastEl = items[items.length - 1];
      const activeEl = document.activeElement as HTMLElement | null;
      const outside = !panelRef.current.current?.contains(activeEl);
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
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refs are stable on purpose
  }, [active]);
}
