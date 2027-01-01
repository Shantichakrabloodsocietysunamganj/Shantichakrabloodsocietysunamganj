"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useTr } from "@/lib/useLang";
import { floatingSlot, useCookieBannerVisible } from "@/components/ui/useCookieBanner";
import { shouldHideFloatingTools } from "@/lib/floating-routes";
import { useEffect, useState } from "react";

// Background alerts/follow-up wait for idle; the heavier AI/voice module
// waits for explicit user intent. They remain available on every page without competing with the hero,
// navigation, and primary emergency actions during initial render.
const AIAssistant = dynamic(() => import("@/components/AIAssistant"), {
  ssr: false,
  loading: LoadingAssistant,
});
const LiveRequestAlert = dynamic(() => import("@/components/LiveRequestAlert"), { ssr: false });
const LiveMessageAlert = dynamic(() => import("@/components/LiveMessageAlert"), { ssr: false });
const RequesterFollowUp = dynamic(() => import("@/components/RequesterFollowUp"), { ssr: false });
const CommandPalette = dynamic(() => import("@/components/CommandPalette"), { ssr: false });

/**
 * ফর্মের পাতায় এবং ঘন পাবলিক ফিড/বিস্তারিত পাতায় AI লঞ্চার দেখানো হয় না —
 * sticky action বা পোস্টের কার্ডের সঙ্গে লেগে যাওয়ার ঝুঁকি এড়াতে। চ্যাট অন্য
 * পাতায় আগের মতোই।
 */
const HIDDEN_LAUNCHER_PATHS = ["/request-blood", "/become-donor", "/sos"];

function hidesLauncher(pathname: string | null): boolean {
  if (!pathname) return false;
  return HIDDEN_LAUNCHER_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

function LoadingAssistant() {
  const cookieBanner = useCookieBannerVisible();
  return <p role="status" className={`fixed right-6 z-floating rounded-xl bg-surface p-3 text-sm text-ink ${floatingSlot(0, cookieBanner)}`}>Loading AI / AI লোড হচ্ছে…</p>;
}

export default function DeferredGlobalTools() {
  const [ready, setReady] = useState(false);
  const [chatRequested, setChatRequested] = useState(false);
  const { en } = useTr();
  const cookieBanner = useCookieBannerVisible();
  const pathname = usePathname();
  const launcherHidden =
    hidesLauncher(pathname) || shouldHideFloatingTools(pathname);

  useEffect(() => {
    const load = () => setReady(true);
    const idle = window.requestIdleCallback?.(load, { timeout: 2000 });
    const fallback = idle === undefined ? window.setTimeout(load, 1200) : undefined;

    return () => {
      if (idle !== undefined) window.cancelIdleCallback?.(idle);
      if (fallback !== undefined) window.clearTimeout(fallback);
    };
  }, []);

  return (
    <>
      <CommandPalette />
      {chatRequested && !launcherHidden ? <AIAssistant initiallyOpen /> : null}
      {!chatRequested && !launcherHidden ? (
        <div className={`fixed right-6 z-floating ${floatingSlot(0, cookieBanner)}`}>
          <button type="button" onClick={() => setChatRequested(true)} aria-label={en ? "Shanti" : "শান্তি"} className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-800 text-white shadow-float hover:bg-brand-700">
            <span aria-hidden="true" className="text-xl">✦</span>
          </button>
        </div>
      ) : null}
      {ready ? (
        <>
          <LiveRequestAlert />
          <LiveMessageAlert />
          <RequesterFollowUp />

        </>
      ) : null}
    </>
  );
}
