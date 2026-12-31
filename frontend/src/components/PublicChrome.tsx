"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * /admin/* পেজ নিজের শেল (সাইডবার + মোবাইল drawer) নিয়ে চলে। কিন্তু রুট
 * লেআউট সব রুটে পাবলিক নেভবার, ফুটার, ফ্লোটিং SOS/চ্যাট বাটন আর মোবাইলের
 * নিচের ট্যাব বসিয়ে দিত — ফলে অ্যাডমিনে ওগুলো সাইডবার/ফর্মের উপর এসে পড়ত
 * (মোবাইলে নিচের ট্যাব সরাসরি ফর্মের ঘর ঢেকে দিত)।
 *
 * রুট লেআউট সার্ভার কম্পোনেন্ট, তাই `usePathname()` ওখানে চলে না — এই ছোট
 * ক্লায়েন্ট গার্ডটাই সেই কাজটা করে। SSR-এও pathname পাওয়া যায়, তাই পাবলিক
 * ক্রোম এক পলকের জন্য জ্বলে উঠে অদৃশ্য হয় না।
 */
export function useIsAdminPath(): boolean {
  const pathname = usePathname() ?? "";
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

/** পাবলিক ক্রোম — অ্যাডমিন রুটে কিছুই রেন্ডার করে না। */
export default function PublicChrome({ children }: { children: ReactNode }) {
  return useIsAdminPath() ? null : <>{children}</>;
}

/**
 * `<main>` — মোবাইলে নিচের ট্যাব ৬৮px উঁচু, তাই সাধারণ পেজে সমান ফাঁকা জায়গা
 * লাগে। অ্যাডমিনে ট্যাবটাই নেই, ওখানে ওই ফাঁকা জায়গা শুধু ফাঁক।
 */
export function MainRegion({ children }: { children: ReactNode }) {
  const isAdmin = useIsAdminPath();
  return (
    <main
      id="main"
      className={
        isAdmin
          ? "min-h-[60vh] min-w-0 overflow-x-clip"
          : "min-h-[60vh] min-w-0 overflow-x-clip pb-[4.25rem] lg:pb-0"
      }
    >
      {children}
    </main>
  );
}
