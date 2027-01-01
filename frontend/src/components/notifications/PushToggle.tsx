"use client";

import { useCallback, useEffect, useState } from "react";
import { Bell, BellOff, BellRing } from "lucide-react";
import { Card, CardBody } from "@/components/ui/Card";
import { Callout } from "@/components/ui/Callout";
import { useTr } from "@/lib/useLang";
import { dbErrorMessage } from "@/lib/dbError";

/**
 * Phase 29 — Web Push চালু/বন্ধ (এই ডিভাইসের জন্য)।
 * সাবস্ক্রিপশন push_subscriptions-এ upsert_my_push_subscription RPC
 * দিয়ে জমা হয়; পাঠানো হয় /api/push/dispatch থেকে।
 */

type PushState = "checking" | "unsupported" | "nokey" | "denied" | "off" | "on";

const VAPID_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
const LS_ENDPOINT = "scbs-push-endpoint";

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export default function PushToggle() {
  const { t: tx, lang } = useTr();
  const [state, setState] = useState<PushState>("checking");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const detect = useCallback(async () => {
    if (
      !("serviceWorker" in navigator) ||
      !("PushManager" in window) ||
      !("Notification" in window)
    ) {
      setState("unsupported");
      return;
    }
    if (!VAPID_KEY) {
      setState("nokey");
      return;
    }
    try {
      const reg = await navigator.serviceWorker.register("/sw.js");
      const sub = await reg.pushManager.getSubscription();
      if (Notification.permission === "denied") {
        setState("denied");
        return;
      }
      if (!sub) {
        setState("off");
        return;
      }
      const { getBrowserClient } = await import("@/lib/supabase/lazy");
      const supabase = await getBrowserClient();
      const { data } = await supabase.rpc(
        "get_my_push_subscription_endpoints",
      );
      const endpoints = Array.isArray(data) ? (data as string[]) : [];
      const mine = endpoints.includes(sub.endpoint);
      if (mine) localStorage.setItem(LS_ENDPOINT, sub.endpoint);
      setState(mine ? "on" : "off");
    } catch {
      setState("off");
    }
  }, []);

  useEffect(() => {
    detect();
  }, [detect]);

  async function enable() {
    setBusy(true);
    setError("");
    try {
      const reg = await navigator.serviceWorker.register("/sw.js");
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        setState("denied");
        setBusy(false);
        return;
      }
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_KEY)
          .buffer as ArrayBuffer,
      });
      const json = sub.toJSON();
      const { getBrowserClient } = await import("@/lib/supabase/lazy");
      const supabase = await getBrowserClient();
      const { error: rpcErr } = await supabase.rpc(
        "upsert_my_push_subscription",
        {
          p_endpoint: json.endpoint ?? "",
          p_p256dh: json.keys?.p256dh ?? "",
          p_auth: json.keys?.auth ?? "",
          p_user_agent: navigator.userAgent,
        },
      );
      if (rpcErr) throw rpcErr;
      if (json.endpoint) localStorage.setItem(LS_ENDPOINT, json.endpoint);
      setState("on");
    } catch (e) {
      setError(dbErrorMessage(e as any, lang));
    }
    setBusy(false);
  }

  async function disable() {
    setBusy(true);
    setError("");
    try {
      const reg = await navigator.serviceWorker.getRegistration("/sw.js");
      const sub = await reg?.pushManager.getSubscription();
      const endpoint =
        sub?.endpoint ?? localStorage.getItem(LS_ENDPOINT) ?? "";
      if (sub) await sub.unsubscribe();
      if (endpoint) {
        const { getBrowserClient } = await import("@/lib/supabase/lazy");
        const supabase = await getBrowserClient();
        const { error: rpcErr } = await supabase.rpc(
          "remove_my_push_subscription",
          { p_endpoint: endpoint },
        );
        if (rpcErr) throw rpcErr;
      }
      localStorage.removeItem(LS_ENDPOINT);
      setState("off");
    } catch (e) {
      setError(dbErrorMessage(e as any, lang));
    }
    setBusy(false);
  }

  return (
    <Card>
      <CardBody className="space-y-3 p-6">
        <h2 className="flex items-center gap-2 font-semibold text-ink">
          <Bell className="h-5 w-5 text-brand" aria-hidden />
          {tx("পুশ নোটিফিকেশন")}
        </h2>
        <p className="text-sm text-ink-2">
          {tx(
            "ব্রাউজার বন্ধ থাকলেও নতুন নোটিশ ও জরুরি সতর্কতা সঙ্গে সঙ্গে পাবেন।",
          )}
        </p>

        {error && <Callout tone="blood">{error}</Callout>}

        {state === "checking" && (
          <p className="text-sm text-ink-3">{tx("লোড হচ্ছে…")}</p>
        )}
        {state === "unsupported" && (
          <p className="text-sm text-ink-3">
            {tx("এই ব্রাউজার পুশ নোটিফিকেশন সমর্থন করে না।")}
          </p>
        )}
        {state === "nokey" && (
          <p className="text-sm text-ink-3">
            {tx("সার্ভারে পুশ এখনো চালু হয়নি।")}
          </p>
        )}
        {state === "denied" && (
          <Callout tone="info">
            {tx("অনুমতি দেওয়া হয়নি। ব্রাউজারের সেটিংস থেকে অনুমতি দিন।")}
          </Callout>
        )}

        {state === "on" && (
          <>
            <p className="text-sm font-medium text-success">
              {tx("এই ডিভাইসে পুশ চালু আছে")}
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={disable}
              className="btn-outline min-h-11"
            >
              <BellOff className="h-4 w-4" aria-hidden />
              {busy ? tx("লোড হচ্ছে…") : tx("পুশ বন্ধ করুন")}
            </button>
          </>
        )}
        {state === "off" && (
          <button
            type="button"
            disabled={busy}
            onClick={enable}
            className="btn-primary min-h-11"
          >
            <BellRing className="h-4 w-4" aria-hidden />
            {busy ? tx("লোড হচ্ছে…") : tx("পুশ চালু করুন")}
          </button>
        )}
      </CardBody>
    </Card>
  );
}
