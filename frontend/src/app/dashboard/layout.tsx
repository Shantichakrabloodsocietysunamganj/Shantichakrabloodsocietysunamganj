import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import DashboardShell from "@/components/dashboard/DashboardShell";

export const metadata: Metadata = {
  title: "ড্যাশবোর্ড | শান্তিচক্র ব্লাড সোসাইটি",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, role, member_no, blood_group, avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  return (
    <DashboardShell
      profile={
        profile ?? {
          id: user.id,
          full_name: user.email ?? null,
          role: "member",
          member_no: null,
          blood_group: null,
          avatar_url: null,
        }
      }
    >
      {children}
    </DashboardShell>
  );
}
