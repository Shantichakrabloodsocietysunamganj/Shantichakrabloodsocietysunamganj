import type { Metadata } from "next";
import { getLang } from "@/lib/i18n-server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { hasAnyPermission } from "@/lib/roles";
import AdminShell from "@/components/admin/AdminShell";

export async function generateMetadata(): Promise<Metadata> {
  // স্ট্যাটিক metadata কুকি পড়তে পারে না — তাই ইংরেজি বেছে নিলেও
  // ব্রাউজার ট্যাব/বুকমার্ক/সার্চে বাংলা শিরোনামই থেকে যেত।
  const lang = await getLang();
  return {
    title: lang === "en" ? "Admin panel | Shantichakra Blood Society Sunamganj" : "অ্যাডমিন প্যানেল | শান্তিচক্র ব্লাড সোসাইটি",
    robots: {
      index: false,
      follow: false,
    },
  };
}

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
  const { data: canReviewDonorRequests } = await supabase.rpc("has_permission", {
    p_permission_key: "donor.contact.requests.manage",
    p_org_id: null,
  });

  return (
    <AdminShell
      profile={profile ?? { full_name: user.email ?? null, role }}
      allowed={canReviewDonorRequests === true || hasAnyPermission(role, [
        "content.manage",
        "donors.manage",
        "campaigns.manage",
        "roster.manage",
        "contact.request.review",
        "finance.read",
        "members.manage",
        "organizations.manage",
        "site.identity.manage",
      ])}
    >
      {children}
    </AdminShell>
  );
}
