"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type TabItem = { href: string; label: string; count?: number };

/**
 * Tabs — একই ধারণার দুই ভিউ (যেমন: রক্তপ্রার্থী / রক্তদাতা) এক জায়গায়।
 * URL-ই সত্য: প্রতিটি tab আসল রুট, তাই SEO ও share-link দুটোই কাজ করে।
 */
export default function Tabs({
  items,
  ariaLabel,
  className = "",
}: {
  items: TabItem[];
  ariaLabel: string;
  className?: string;
}) {
  const pathname = usePathname();

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`scroll-x flex items-center gap-1.5 rounded-2xl border border-line bg-surface p-1.5 shadow-xs ${className}`}
    >
      {items.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            role="tab"
            aria-selected={active}
            className={`inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 text-ui-sm font-semibold transition-colors ${
              active
                ? "bg-brand-600 text-white shadow-xs"
                : "text-ink-2 hover:bg-surface-2 hover:text-ink"
            }`}
          >
            {item.label}
            {typeof item.count === "number" && item.count > 0 && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                  active ? "bg-surface text-white" : "bg-surface-3 text-ink-2"
                }`}
              >
                {item.count}
              </span>
            )}
          </Link>
        );
      })}
    </div>
  );
}
