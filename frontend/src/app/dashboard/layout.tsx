import type { Metadata } from "next";
import { getLang } from "@/lib/i18n-server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import DashboardShell from "@/components/dashboard/DashboardShell";

export async function generateMetadata(): Promise<Metadata> {
  // স্ট্যাটিক metadata কুকি পড়তে পারে না — তাই ইংরেজি বেছে নিলেও
  // ব্রাউজার ট্যাব/বুকমার্ক/সার্চে বাংলা শিরোনামই থেকে যেত।
  const lang = await getLang();
  return {
    title: lang === "en" ? "Dashboard | Shantichakra Blood Society Sunamganj" : "ড্যাশবোর্ড | শান্তিচক্র ব্লাড সোসাইটি",
    robots: {
      index: false,
      follow: false,
    },
  };
}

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
