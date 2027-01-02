"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import LeftRail, { type RailProfile } from "./LeftRail";
import RightRail from "./RightRail";

/**
 * PublicRails — Phase 7 Desktop Blueprint-এর তিন-কলাম ফ্রেম।
 * ≥1280px (xl)-এ eligible পাবলিক পেজে [বাম রেল | কনটেন্ট | ডান রেল]
 * গ্রিড বসায়; rect নিচে পুরোপুরি inert (শুধু children)। রেলগুলো
 * shortcut স্তর — কোনো ফিচার শুধু রেলে থাকে না (canonical পেজই আসল)।
 *
 * Eligible: feed-ধাঁচের পাবলিক পেজ (হোম, রক্ত ফিড+বিস্তারিত, সম্প্রদায়+
 * পোস্ট, ক্যাম্পেইন, দাতা তালিকা+প্রোফাইল)। বাদ: /admin/* (নিজের শেল),
 * /dashboard/* (DashboardShell), auth ও আবেদন ফর্ম (একক কলামই ঠিক),
 * আর্টিকেল পেজ (মাঝখানে কেন্দ্রীভূত অবস্থাই ভালো)।
 */
const RAIL_PREFIXES = [
  "/requests",
  "/community",
  "/campaigns",
  "/donors",
  "/donor/",
  "/donors-roster",
];

function railsEligible(pathname: string): boolean {
  if (pathname === "/") return true;
  return RAIL_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(p.endsWith("/") ? p : `${p}/`),
  );
}

export default function PublicRails({
  profile,
  emergencyPhone,
  children,
}: {
  profile: RailProfile;
  emergencyPhone: string | null;
  children: ReactNode;
}) {
  const pathname = usePathname() ?? "";
  if (!railsEligible(pathname)) return <>{children}</>;

  return (
    <div className="mx-auto w-full max-w-[1400px] xl:px-6">
      <div className="xl:grid xl:grid-cols-[260px_minmax(0,1fr)_320px] xl:gap-6">
        <aside className="hidden xl:block">
          <div className="sticky top-24 pt-6">
            <LeftRail profile={profile} />
          </div>
        </aside>
        <div className="min-w-0">{children}</div>
        <aside className="hidden xl:block">
          <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pb-6 pl-1 pt-6">
            <RightRail emergencyPhone={emergencyPhone} />
          </div>
        </aside>
      </div>
    </div>
  );
}
