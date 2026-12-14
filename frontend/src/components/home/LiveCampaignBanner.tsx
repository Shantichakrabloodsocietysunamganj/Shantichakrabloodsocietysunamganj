"use client";

// Home-এর উপরের ব্যানার — সার্ভারের `/api/data/campaigns` থেকে তালিকা নেয়,
// তারপর সময় বুঝে "ক্যাম্পেইন চলছে" দেখায়। ডেটা না এলে বা কোনো ক্যাম্পেইন
// না চললে কিছুই দেখায় না (খালি জায়গা যেন না থাকে)।

import { useEffect, useState } from "react";
import CampaignBanner from "@/components/CampaignBanner";
import type { Campaign } from "@/lib/campaigns";

export default function LiveCampaignBanner() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);

  useEffect(() => {
    let alive = true;
    fetch("/api/data/campaigns", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { campaigns: [] }))
      .then((d) => {
        if (alive && Array.isArray(d?.campaigns)) setCampaigns(d.campaigns);
      })
      .catch(() => {
        /* ব্যানার না দেখানোই ঠিক — ভুল দেখানোর চেয়ে ভালো */
      });
    return () => {
      alive = false;
    };
  }, []);

  if (campaigns.length === 0) return null;
  return <CampaignBanner campaigns={campaigns} />;
}
