import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isStaffRole } from "@/lib/roles";
import AdminShell from "@/components/admin/AdminShell";

export const metadata: Metadata = {
  title: "অ্যাডমিন প্যানেল | শান্তিচক্র ব্লাড সোসাইটি",
  robots: {
    index: false,
    follow: false,
  },
};

/**
 * Admin layout — একটাই জায়গায় server-side guard।
 * আগে ২০টি admin পেজের প্রত্যেকটি আলাদা client-side redirect লিখত;
 * এখন লগইন ছাড়া কেউ ঢুকলে সরাসরি `/login`-এ যায় (RLS তো আছেই)।
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=/admin");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role, avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  const role = profile?.role ?? null;

  return (
    <AdminShell
      profile={profile ?? { full_name: user.email ?? null, role }}
      allowed={isStaffRole(role)}
    >
      {children}
    </AdminShell>
  );
}
