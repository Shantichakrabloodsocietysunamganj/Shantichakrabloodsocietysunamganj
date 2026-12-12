"use client";

// =============================================================
// QuickActions — ড্যাশবোর্ডের প্রথম জিনিস যা চোখে পড়ে।
//
// আগে সদস্য লগইন করলে ড্যাশবোর্ডে খুব কম কাজের জিনিস থাকত (প্রোফাইল
// ট্যাব), ফলে "অ্যাপ" না লাগিয়ে "একটা ফর্ম" লাগত। এখন পদ অনুযায়ী
// সবচেয়ে দরকারি কাজগুলো কার্ড-গ্রিডে — যে কাজের অনুমতি নেই সেটি
// দেখানোই হয় না (সার্ভার/RLS-ই আসল সীমা, এটা শুধু UX)।
// =============================================================

import Link from "next/link";
import {
  CalendarCheck,
  ReceiptText,
  Droplet,
  KeyRound,
  ShieldCheck,
  UserPlus,
  Users,
  Wallet,
  Building2,
  ClipboardList,
  FileSearch,
} from "lucide-react";
import {
  canInviteRoles,
  canReadDonorDirectory,
  isAdminRole,
  isFinanceRole,
  isPartnerRole,
  isStaffRole,
} from "@/lib/roles";
import { useTr } from "@/lib/useLang";

type Action = {
  href: string;
  label: string;
  hint: string;
  Icon: typeof Droplet;
  tone: "brand" | "blood" | "neutral";
};

export default function QuickActions({
  role,
  hasDonorProfile,
  pendingApprovals = 0,
}: {
  role: string | null;
  hasDonorProfile: boolean;
  pendingApprovals?: number;
}) {
  const { t: tx } = useTr();

  const actions: Action[] = [];

  // সবার জন্য
  actions.push({
    href: "/dashboard/dues",
    label: tx("আমার চাঁদা"),
    hint: tx("১২ মাসের হিসাব ও বকেয়া"),
    Icon: CalendarCheck,
    tone: "neutral",
  });

  actions.push({
    href: "/dashboard/dues/receipts",
    label: tx("চাঁদার রসিদ"),
    hint: tx("প্রিন্ট ও যাচাই"),
    Icon: ReceiptText,
    tone: "neutral",
  });

  if (!hasDonorProfile) {
    actions.push({
      href: "/become-donor",
      label: tx("রক্তদাতা হিসেবে যোগ দিন"),
      hint: tx("রক্তদাতা হিসেবে নিবন্ধন করুন"),
      Icon: Droplet,
      tone: "blood",
    });
  }

  if (canReadDonorDirectory(role)) {
    actions.push({
      href: "/dashboard/donors",
      label: tx("দাতা ব্যবস্থাপনা"),
      hint: tx("যোগ, সম্পাদনা, নম্বর"),
      Icon: Droplet,
      tone: "brand",
    });
  }

  if (isStaffRole(role)) {
    actions.push({
      href: "/dashboard/donors/consent",
      label: tx("সম্মতি ও গোপনীয়তা"),
      hint: tx("তালিকা ও নম্বর-দেখার রিপোর্ট"),
      Icon: ShieldCheck,
      tone: "neutral",
    });
  }

  if (isFinanceRole(role)) {
    actions.push({
      href: "/dashboard/finance",
      label: tx("আর্থিক হিসাব"),
      hint: tx("ভাউচার, আয়-ব্যয়, রিপোর্ট"),
      Icon: Wallet,
      tone: "brand",
    });
  }

  if (isAdminRole(role)) {
    actions.push({
      href: "/dashboard/members",
      label: tx("সদস্য ব্যবস্থাপনা"),
      hint: tx("পদ, সক্রিয়তা, নম্বর-অনুমতি"),
      Icon: Users,
      tone: "neutral",
    });
  }

  if (canInviteRoles(role).length > 0) {
    actions.push({
      href: "/dashboard/invitations",
      label: tx("আমন্ত্রণ পাঠান"),
      hint: tx("লিংক দিয়ে নতুন সদস্য"),
      Icon: UserPlus,
      tone: "neutral",
    });
  }

  if (isStaffRole(role)) {
    actions.push({
      href: "/dashboard/approvals",
      label: tx("অনুমোদন"),
      hint:
        pendingApprovals > 0
          ? `${pendingApprovals} ${tx("অপেক্ষমাণ")}`
          : tx("কোনো অপেক্ষমাণ নেই"),
      Icon: ClipboardList,
      tone: pendingApprovals > 0 ? "blood" : "neutral",
    });
    actions.push({
      href: "/admin",
      label: tx("অ্যাডমিন প্যানেল"),
      hint: tx("কনটেন্ট ও সেটিংস"),
      Icon: Building2,
      tone: "neutral",
    });
  }

  if (isPartnerRole(role)) {
    actions.push({
      href: "/dashboard/donors",
      label: tx("আমার সংগঠন"),
      hint: tx("নাম, লোগো ও নিজের দাতা"),
      Icon: Building2,
      tone: "brand",
    });
  }

  // সবার জন্য — নিরাপত্তা
  actions.push({
    href: "/dashboard/settings",
    label: tx("নিরাপত্তা"),
    hint: tx("পাসওয়ার্ড ও ২-ধাপ যাচাই"),
    Icon: KeyRound,
    tone: "neutral",
  });

  if (actions.length === 0) return null;

  const toneStyles: Record<Action["tone"], string> = {
    brand: "bg-tint text-on-tint",
    blood: "bg-blood-50 text-blood dark:bg-blood-950 dark:text-blood-300",
    neutral: "bg-surface-2 text-ink-2",
  };

  return (
    <section aria-labelledby="quick-actions-heading" className="mb-6">
      <h2 id="quick-actions-heading" className="mb-3 text-sm font-bold text-ink">
        {tx("দ্রুত কাজ")}
      </h2>
      <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
        {actions.map(({ href, label, hint, Icon, tone }) => (
          <li key={href}>
            <Link
              href={href}
              className="focus-ring shadow-xs flex h-full flex-col gap-2 rounded-2xl border border-line bg-surface p-3.5 transition-colors hover:border-brand-300 hover:bg-tint/40"
            >
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-xl ${toneStyles[tone]}`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold leading-snug text-ink">
                  {label}
                </span>
                <span className="mt-0.5 block text-[11px] leading-tight text-ink-3">
                  {hint}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
