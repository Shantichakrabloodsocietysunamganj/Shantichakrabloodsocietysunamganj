// =============================================================
//  "আজকের কাজ" — ড্যাশবোর্ড হোমের পদ-ভিত্তিক কার্ড নির্বাচন।
//  পিওর ফাংশন: কোন কার্ড কোন অনুমতিতে দেখাবে তা এখানে, UI-তে নয়।
//  সার্ভার/RLS-ই আসল সীমা; এটি শুধু কোন কাজ দেখানো হবে তা ঠিক করে।
// =============================================================

import { isFinanceRole, roleHas } from "@/lib/roles";

export type TaskKind =
  | "approvals"
  | "contact_reveal"
  | "donor_phone"
  | "dues_arrears"
  | "my_dues";

export type TaskCard = { kind: TaskKind; href: string };

/** কোন পদে কোন কাজের কার্ড দেখাবে — অনুমতি-ভিত্তিক। */
export function todayTaskCards(role: string | null | undefined): TaskCard[] {
  const cards: TaskCard[] = [];
  // অনুমোদন-সারি: রোল/সদস্য/ফোন-পরিবর্তনের সিদ্ধান্ত — members.manage-এর কাজ।
  if (roleHas(role, "members.manage")) {
    cards.push({ kind: "approvals", href: "/dashboard/approvals" });
  }
  if (roleHas(role, "contact.request.review")) {
    cards.push({ kind: "contact_reveal", href: "/admin/contact-requests" });
  }
  if (roleHas(role, "donor.contact.requests.manage")) {
    cards.push({ kind: "donor_phone", href: "/admin/donor-requests" });
  }
  if (isFinanceRole(role)) {
    cards.push({ kind: "dues_arrears", href: "/dashboard/dues" });
  } else {
    cards.push({ kind: "my_dues", href: "/dashboard/dues" });
  }
  return cards;
}
