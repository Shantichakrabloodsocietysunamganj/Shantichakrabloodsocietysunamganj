"use client";

import type { ReactNode } from "react";
import { trackEvent } from "@/lib/analytics";

/** tel: লিংক — চাপলে শুধু "কোন ধরনের প্রতিষ্ঠান" রেকর্ড হয়, নম্বর নয়। */
export default function CallLink({
  phone,
  facilityType,
  district,
  className,
  children,
}: {
  phone: string;
  facilityType: string;
  district: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <a
      href={`tel:${phone.replace(/[^\d+]/g, "")}`}
      className={className}
      onClick={() => trackEvent("emergency_call", { facility_type: facilityType, district })}
    >
      {children}
    </a>
  );
}
