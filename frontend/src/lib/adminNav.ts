// =============================================================
//  Admin navigation model — এক জায়গা থেকে সব admin মডিউলের লিংক।
//  আগে `/admin`-এর overview পেজেই ২০টি লিংক হার্ডকোড ছিল;
//  কোনো সাইডবার ছিল না, তাই এক মডিউল থেকে অন্যটিতে যেতে
//  browser back লাগত। এখন একটাই উৎস।
// =============================================================

import {
  Activity,
  BarChart3,
  Bell,
  CalendarDays,
  Megaphone,
  ClipboardList,
  Droplets,
  FileText,
  Handshake,
  HelpCircle,
  Image as ImageIcon,
  LayoutDashboard,
  Newspaper,
  Phone,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export type AdminItem = {
  href: string;
  labelBn: string;
  labelEn: string;
  Icon: LucideIcon;
  /** গুরুত্বপূর্ণ স্তর (সেটিংস, ব্যবহারকারী, SEO) — isAdminRole */
  adminOnly?: boolean;
  /** আর্থিক মডিউল — isFinanceRole */
  finance?: boolean;
};

export type AdminGroup = {
  id: string;
  titleBn: string;
  titleEn: string;
  items: AdminItem[];
};

export const ADMIN_GROUPS: AdminGroup[] = [
  {
    id: "overview",
    titleBn: "সারসংক্ষেপ",
    titleEn: "Overview",
    items: [
      { href: "/admin", labelBn: "ড্যাশবোর্ড", labelEn: "Dashboard", Icon: LayoutDashboard },
      { href: "/admin/activity", labelBn: "অ্যাক্টিভিটি লগ", labelEn: "Activity log", Icon: Activity },
      { href: "/admin/reports", labelBn: "রিপোর্ট", labelEn: "Reports", Icon: BarChart3 },
    ],
  },
  {
    id: "blood",
    titleBn: "রক্ত সেবা",
    titleEn: "Blood operations",
    items: [
      { href: "/admin/donations", labelBn: "রক্তদান রেকর্ড", labelEn: "Donation records", Icon: Droplets },
      { href: "/admin/donor-requests", labelBn: "দাতার ফোন অনুরোধ", labelEn: "Donor phone requests", Icon: Phone },
      { href: "/admin/broadcast", labelBn: "নোটিফিকেশন প্রেরণ", labelEn: "Broadcast", Icon: Bell },
    ],
  },
  {
    id: "content",
    titleBn: "কনটেন্ট",
    titleEn: "Content",
    items: [
      { href: "/admin/blog", labelBn: "ব্লগ", labelEn: "Blog", Icon: FileText },
      { href: "/admin/events", labelBn: "কর্মসূচি", labelEn: "Events", Icon: CalendarDays },
      { href: "/admin/campaigns", labelBn: "ক্যাম্পেইন ও দাতা তালিকা", labelEn: "Campaigns & donor rosters", Icon: Megaphone },
      { href: "/admin/media", labelBn: "মিডিয়া লাইব্রেরি", labelEn: "Media library", Icon: ImageIcon },
      { href: "/admin/media-coverage", labelBn: "মিডিয়া কভারেজ", labelEn: "Media coverage", Icon: Newspaper },
      { href: "/admin/testimonials", labelBn: "মতামত", labelEn: "Testimonials", Icon: ClipboardList },
      { href: "/admin/faq", labelBn: "সাধারণ প্রশ্ন", labelEn: "FAQ", Icon: HelpCircle },
    ],
  },
  {
    id: "people",
    titleBn: "মানুষ",
    titleEn: "People",
    items: [
      { href: "/admin/committee", labelBn: "কমিটি", labelEn: "Committee", Icon: Users },
      { href: "/admin/volunteers", labelBn: "স্বেচ্ছাসেবক", labelEn: "Volunteers", Icon: Users },
      { href: "/admin/users", labelBn: "ব্যবহারকারী ও রোল", labelEn: "Users & roles", Icon: ShieldCheck, adminOnly: true },
      { href: "/admin/partners", labelBn: "সহযোগী সংগঠন", labelEn: "Partners", Icon: Handshake },
    ],
  },
  {
    id: "finance",
    titleBn: "আর্থিক",
    titleEn: "Finance",
    items: [
      { href: "/admin/donation-methods", labelBn: "ডোনেশন মেথড", labelEn: "Donation methods", Icon: Wallet, finance: true },
    ],
  },
  {
    id: "system",
    titleBn: "সিস্টেম",
    titleEn: "System",
    items: [
      { href: "/admin/settings", labelBn: "সাইট সেটিংস", labelEn: "Site settings", Icon: Settings, adminOnly: true },
      { href: "/admin/seo", labelBn: "SEO সেটিংস", labelEn: "SEO settings", Icon: Search, adminOnly: true },
      { href: "/admin/import", labelBn: "CSV ইমপোর্ট", labelEn: "CSV import", Icon: Upload, adminOnly: true },
      { href: "/admin/trash", labelBn: "ট্র্যাশ", labelEn: "Trash", Icon: Trash2 },
    ],
  },
];

export const ADMIN_ITEMS: AdminItem[] = ADMIN_GROUPS.flatMap((g) => g.items);

/** বর্তমান রুট অনুযায়ী সক্রিয় মেনু আইটেম (longest match wins) */
export function activeAdminItem(pathname: string): AdminItem | undefined {
  return [...ADMIN_ITEMS]
    .sort((a, b) => b.href.length - a.href.length)
    .find((item) => (item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href)));
}
