"use client";

import dynamic from "next/dynamic";
import { useTr } from "@/lib/useLang";
import { floatingSlot, useCookieBannerVisible } from "@/components/ui/useCookieBanner";
import { useEffect, useState } from "react";

// Background alerts/follow-up wait for idle; the heavier AI/voice module
// waits for explicit user intent. They remain available on every page without competing with the hero,
// navigation, and primary emergency actions during initial render.
const AIAssistant = dynamic(() => import("@/components/AIAssistant"), {
  ssr: false,
  loading: LoadingAssistant,
});
const LiveRequestAlert = dynamic(() => import("@/components/LiveRequestAlert"), { ssr: false });
const RequesterFollowUp = dynamic(() => import("@/components/RequesterFollowUp"), { ssr: false });
const CommandPalette = dynamic(() => import("@/components/CommandPalette"), { ssr: false });

function LoadingAssistant() {
  const cookieBanner = useCookieBannerVisible();
  return <p role="status" className={`fixed right-6 z-floating rounded-xl bg-surface p-3 text-sm text-ink ${floatingSlot(0, cookieBanner)}`}>Loading AI / AI লোড হচ্ছে…</p>;
}

export default function DeferredGlobalTools() {
  const [ready, setReady] = useState(false);
  const [chatRequested, setChatRequested] = useState(false);
  const { en } = useTr();
  const cookieBanner = useCookieBannerVisible();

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
      {chatRequested ? <AIAssistant initiallyOpen /> : (
        <div className={`fixed right-6 z-floating ${floatingSlot(0, cookieBanner)}`}>
          <button type="button" onClick={() => setChatRequested(true)} aria-label={en ? "Shanti" : "শান্তি"} className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-800 text-white shadow-float hover:bg-brand-700">
            <span aria-hidden="true" className="text-xl">✦</span>
          </button>
        </div>
      )}
      {ready ? (
        <>
          <LiveRequestAlert />
          <RequesterFollowUp />

        </>
      ) : null}
    </>
  );
}
