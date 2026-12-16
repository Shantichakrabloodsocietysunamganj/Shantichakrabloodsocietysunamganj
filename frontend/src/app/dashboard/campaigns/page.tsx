"use client";

// Individual campaign managers may not be staff and must not receive the
// broader /admin surface. Reuse the permission-checked campaign module here.
import CampaignManagement from "@/components/admin/CampaignManagement";

export default function DashboardCampaignsPage() {
  return <CampaignManagement />;
}
