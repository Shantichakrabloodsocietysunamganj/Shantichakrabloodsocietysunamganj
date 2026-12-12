"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { CircleCheck, Info, TriangleAlert, type LucideIcon } from "lucide-react";
import { useTr } from "@/lib/useLang";

type ToastType = "success" | "error" | "info";
type Toast = { id: number; type: ToastType; msg: string };

const ToastCtx = createContext<(type: ToastType, msg: string) => void>(() => {});

export function useToast() {
  return useContext(ToastCtx);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const { t: tx } = useTr();

  const push = useCallback((type: ToastType, msg: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, type, msg }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);

  const icons: Record<ToastType, LucideIcon> = { success: CircleCheck, error: TriangleAlert, info: Info };
  const colors: Record<ToastType, string> = {
    success: "bg-success-500",
    error: "bg-blood-600",
    info: "bg-brand-600",
  };

  return (
    <ToastCtx.Provider value={push}>
      {children}
      {/*
        স্ক্রিন-রিডার: error আলাদা polite লাইভ অঞ্চলে যায় না — আলাদা region
        বানালে দুটোই একসাথে পড়া হয়। বরং পুরো পাত্রটাই role="status" নয়,
        alert-এর জন্য assertive রাখা হয়েছে। ভিজ্যুয়ালি কোথায় বসে তা
        bottom-6; কিন্তু মোবাইলে bottom-nav (6৮px) এর নিচে চাপা পড়ত, তাই
        nav-এর উপরে ঠেলে দেওয়া হয়েছে।
      */}
      <div
        role="region"
        aria-label={tx("Notifications")}
        className="pointer-events-none fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-1/2 z-toast flex w-[min(92vw,26rem)] -translate-x-1/2 flex-col items-center gap-2 lg:bottom-6"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.type === "error" ? "alert" : "status"}
            aria-live={t.type === "error" ? "assertive" : "polite"}
            className={`animate-fade-up flex w-full items-start gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-white shadow-float ${colors[t.type]}`}
          >
            {(() => {
              const Icon = icons[t.type];
              return <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />;
            })()}
            <span className="min-w-0 flex-1 break-words">{t.msg}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
