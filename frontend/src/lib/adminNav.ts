// =============================================================
//  Admin navigation model — এক জায়গা থেকে সব admin মডিউলের লিংক।
//  আগে `/admin`-এর overview পেজেই ২০টি লিংক হার্ডকোড ছিল;
//  কোনো সাইডবার ছিল না, তাই এক মডিউল থেকে অন্যটিতে যেতে
//  browser back লাগত। এখন একটাই উৎস।
//
//  প্রতিটি অপশনের পাশে **কোন অনুমতি লাগে** সেটাই লেখা। মেনু দুটি জায়গায়
//  (সাইডবার ও overview-র গ্রিড) একই নিয়মে ছাঁটা হয় — `canSeeAdminItem()`।
//  আগে একজন সাধারণ মডারেটর "রিপোর্ট" ও "ট্র্যাশ" মেনুতে দেখতেন, কিন্তু
//  ভেতরে ঢুকলে "প্রবেশাধিকার নেই" পেতেন; আর "নোটিফিকেশন প্রেরণ" মেনুতে
//  দেখতেন অথচ তার অনুমতিই ছিল না। (প্রতিষ্ঠাতা, ২০২৬-১২-১২)
// =============================================================

import {
  Activity,
  Building2,
  CalendarCheck2,
  MapPin,
  NotebookText,
  UsersRound,
  BarChart3,
  Bell,
  CalendarDays,
  ClipboardList,
  Droplets,
  FileText,
  Gauge,
  Handshake,
  HelpCircle,
  Image as ImageIcon,
  LayoutDashboard,
  Newspaper,
  ScrollText,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  TrendingUp,
  Upload,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { hasAnyPermission, type Permission } from "./roles";

export type AdminItem = {
  href: string;
  labelBn: string;
  labelEn: string;
  Icon: LucideIcon;
  /**
   * এই মডিউলে ঢুকতে যে অনুমতির অন্তত একটি লাগে। খালি/অনুপস্থিত = শুধু
   * স্টাফ-স্তরের পাতা (সব কর্মকর্তা দেখেন)। "স্টাফ" নিজে কোনো অনুমতি নয় —
   * নিচের `STAFF_VIEW_PERMISSION` ব্যাখ্যা করে।
   */
  permissions?: readonly Permission[];
};

export type AdminGroup = {
  id: string;
  titleBn: string;
  titleEn: string;
  items: AdminItem[];
};

/**
 * স্টাফ-স্তরের পাতা (ব্লগ, FAQ, ছবি, কমিটি, রেকর্ড...) — ডেটাবেসে এর
 * নির্দিষ্ট `permission_key` নেই; `is_staff()` স্তরই সীমা। সহযোগী সংগঠন
 * `donors.manage` পেলেও স্টাফ নয় — তাই এই পাতাগুলোর জন্য আলাদা
 * `staff.access` (roles.ts-এ STAFF_ROLES = এই অনুমতি)।
 */
const STAFF_VIEW_PERMISSION: readonly Permission[] = ["staff.access"];

/**
 * প্রকাশ্য কনটেন্ট — ব্লগ, কর্মসূচি, ছবি, মিডিয়া কভারেজ, মতামত, FAQ, কমিটি।
 * প্রতিষ্ঠাতা, অ্যাডমিন, সভাপতি, সাধারণ সম্পাদক; মডারেটর/ক্যাশিয়ার নয়
 * (প্রয়াজনে ব্যক্তি-ভিত্তিক গ্র্যান্ট দিয়ে দেওয়া যায়)।
 */
const CONTENT_PERMISSION: readonly Permission[] = ["content.manage"];

export const ADMIN_GROUPS: AdminGroup[] = [
  {
    id: "overview",
    titleBn: "সারসংক্ষেপ",
    titleEn: "Overview",
    items: [
      { href: "/admin", labelBn: "ড্যাশবোর্ড", labelEn: "Dashboard", Icon: LayoutDashboard, permissions: STAFF_VIEW_PERMISSION },
      { href: "/admin/activity", labelBn: "অ্যাক্টিভিটি লগ", labelEn: "Activity log", Icon: Activity, permissions: STAFF_VIEW_PERMISSION },
      { href: "/admin/reports", labelBn: "রিপোর্ট", labelEn: "Reports", Icon: BarChart3, permissions: ["finance.read"] },
    ],
  },
  {
    id: "blood",
    titleBn: "রক্ত সেবা",
    titleEn: "Blood operations",
    items: [
      { href: "/admin/control-center", labelBn: "কন্ট্রোল সেন্টার", labelEn: "Control center", Icon: Gauge, permissions: STAFF_VIEW_PERMISSION },
      { href: "/admin/trust", labelBn: "আস্থা ও রিপোর্ট", labelEn: "Trust & reports", Icon: ScrollText, permissions: STAFF_VIEW_PERMISSION },
      { href: "/admin/donations", labelBn: "রক্তদান রেকর্ড", labelEn: "Donation records", Icon: Droplets, permissions: STAFF_VIEW_PERMISSION },
      { href: "/admin/community", labelBn: "সম্প্রদায় পরিচালনা", labelEn: "Community moderation", Icon: Users, permissions: STAFF_VIEW_PERMISSION },
      { href: "/admin/donor-requests", labelBn: "দাতার ফোন অনুরোধ", labelEn: "Donor phone requests", Icon: Bell, permissions: ["donor.contact.requests.manage"] },
      // নোটিফিকেশন পাঠানো অর্থ ও সদস্য-তথ্য ছুঁতে পারে — অ্যাডমিন-স্তরের কাজ
      { href: "/admin/broadcast", labelBn: "নোটিফিকেশন প্রেরণ", labelEn: "Broadcast", Icon: Bell, permissions: ["site.identity.manage"] },
    ],
  },
  {
    id: "campaigns",
    titleBn: "ক্যাম্পেইন",
    titleEn: "Campaigns",
    items: [
      { href: "/admin/campaigns", labelBn: "ক্যাম্পেইন", labelEn: "Campaigns", Icon: CalendarDays, permissions: ["campaigns.manage"] },
      { href: "/admin/roster", labelBn: "দাতা-তালিকা (খাতার বদলে)", labelEn: "Donor roster", Icon: ClipboardList, permissions: ["roster.manage"] },
      { href: "/admin/contact-requests", labelBn: "নম্বরের অনুরোধ", labelEn: "Number requests", Icon: Bell, permissions: ["contact.request.review"] },
    ],
  },
  {
    id: "organization",
    titleBn: "সংগঠন",
    titleEn: "Organization",
    items: [
      { href: "/admin/organization", labelBn: "সংগঠন ড্যাশবোর্ড", labelEn: "Organization dashboard", Icon: Building2, permissions: STAFF_VIEW_PERMISSION },
      { href: "/admin/teams", labelBn: "দল ব্যবস্থাপনা", labelEn: "Teams", Icon: UsersRound, permissions: ["teams.manage"] },
      { href: "/admin/attendance", labelBn: "উপস্থিতি", labelEn: "Attendance", Icon: CalendarCheck2, permissions: ["attendance.manage"] },
      { href: "/admin/meetings", labelBn: "সভা", labelEn: "Meetings", Icon: NotebookText, permissions: ["meetings.manage"] },
      { href: "/admin/areas", labelBn: "এলাকা ও শাখা", labelEn: "Areas & branches", Icon: MapPin, permissions: ["areas.manage"] },
    ],
  },
  {
    id: "content",
    titleBn: "কনটেন্ট",
    titleEn: "Content",
    items: [
      { href: "/admin/blog", labelBn: "ব্লগ", labelEn: "Blog", Icon: FileText, permissions: CONTENT_PERMISSION },
      { href: "/admin/events", labelBn: "কর্মসূচি", labelEn: "Events", Icon: CalendarDays, permissions: CONTENT_PERMISSION },
      { href: "/admin/media", labelBn: "মিডিয়া লাইব্রেরি", labelEn: "Media library", Icon: ImageIcon, permissions: CONTENT_PERMISSION },
      { href: "/admin/media-coverage", labelBn: "মিডিয়া কভারেজ", labelEn: "Media coverage", Icon: Newspaper, permissions: CONTENT_PERMISSION },
      { href: "/admin/testimonials", labelBn: "মতামত", labelEn: "Testimonials", Icon: ClipboardList, permissions: CONTENT_PERMISSION },
      { href: "/admin/faq", labelBn: "সাধারণ প্রশ্ন", labelEn: "FAQ", Icon: HelpCircle, permissions: CONTENT_PERMISSION },
    ],
  },
  {
    id: "people",
    titleBn: "মানুষ",
    titleEn: "People",
    items: [
      { href: "/admin/committee", labelBn: "কমিটি", labelEn: "Committee", Icon: Users, permissions: CONTENT_PERMISSION },
      { href: "/admin/volunteers", labelBn: "স্বেচ্ছাসেবক", labelEn: "Volunteers", Icon: Users, permissions: ["volunteers.manage"] },
      // ব্যবহারকারী ও রোল — পদ দেওয়া/কাড়া; স্পষ্টভাবে members.manage
      { href: "/admin/users", labelBn: "ব্যবহারকারী ও রোল", labelEn: "Users & roles", Icon: ShieldCheck, permissions: ["members.manage"] },
      { href: "/admin/partners", labelBn: "সহযোগী সংগঠন", labelEn: "Partners", Icon: Handshake, permissions: ["organizations.manage"] },
    ],
  },
  {
    id: "finance",
    titleBn: "আর্থিক",
    titleEn: "Finance",
    items: [
      { href: "/admin/donation-methods", labelBn: "ডোনেশন মেথড", labelEn: "Donation methods", Icon: Wallet, permissions: ["finance.read"] },
    ],
  },
  {
    id: "system",
    titleBn: "সিস্টেম",
    titleEn: "System",
    items: [
      { href: "/admin/settings", labelBn: "সাইট সেটিংস", labelEn: "Site settings", Icon: Settings, permissions: ["site.identity.manage"] },
      { href: "/admin/seo", labelBn: "SEO সেটিংস", labelEn: "SEO settings", Icon: Search, permissions: ["site.identity.manage"] },
      { href: "/admin/import", labelBn: "CSV ইমপোর্ট", labelEn: "CSV import", Icon: Upload, permissions: STAFF_VIEW_PERMISSION },
      { href: "/admin/trash", labelBn: "ট্র্যাশ", labelEn: "Trash", Icon: Trash2, permissions: STAFF_VIEW_PERMISSION },
    ],
  },
];

export const ADMIN_ITEMS: AdminItem[] = ADMIN_GROUPS.flatMap((g) => g.items);

/** এই পদটি এই মডিউলটি দেখতে/খুলতে পারবে কি? */
export function canSeeAdminItem(role: string | null | undefined, item: AdminItem): boolean {
  return hasAnyPermission(role, item.permissions ?? STAFF_VIEW_PERMISSION);
}

/** গ্রুপ ধরে ধরে কেবল সেই অপশনগুলো, যেগুলো ওই পদে সত্যিই আছে। */
export function adminGroupsFor(role: string | null | undefined): AdminGroup[] {
  return ADMIN_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => canSeeAdminItem(role, item)),
  })).filter((group) => group.items.length > 0);
}

/** বর্তমান রুটের অপশনটি — ওই পদে দেখা না গেলেও নামটি পাওয়া যায় (প্রতিরোধ বার্তার জন্য)। */
export function activeAdminItem(pathname: string): AdminItem | undefined {
  return [...ADMIN_ITEMS]
    .sort((a, b) => b.href.length - a.href.length)
    .find((item) => (item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href)));
}
