import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { absoluteUrl } from "@/lib/site-url";
import { tr, type Lang } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export interface BreadcrumbItem {
  name: string;
  /** Site-relative path, e.g. "/faq". */
  href: string;
}

/**
 * দৃশ্যমান breadcrumb + একই তথ্যের BreadcrumbList JSON-LD।
 *
 * আগে ২৭টি পেজে শুধু JSON-LD বসানো ছিল কিন্তু পর্দায় কিছু দেখা যেত না —
 * Google-এর নির্দেশনা অনুযায়ী structured data আর দৃশ্যমান কনটেন্ট মেলা
 * উচিত। এখন একই `items` থেকে দুটোই তৈরি হয়, তাই দুটো কখনো আলাদা হতে পারে না।
 *
 * সার্ভার কম্পোনেন্ট হিসেবে ব্যবহারযোগ্য (কোনো state নেই); ক্রমটি
 * হোম → … → বর্তমান পেজ, শেষটি লিংক নয় বরং `aria-current="page"`।
 */
/**
 * Sync presentational core (Phase 30d): pages that already resolved
 * `lang` server-side render this directly — an async child component
 * breaks test renderers that await only the page component, and adds
 * nothing when lang is already in hand.
 */
export function BreadcrumbList({
  items,
  lang,
}: {
  items: BreadcrumbItem[];
  lang: Lang;
}) {
  if (items.length === 0) return null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.href),
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <nav aria-label={tr("Breadcrumb", lang)} className="mb-5">
        <ol className="flex flex-wrap items-center gap-x-1 gap-y-1 text-ui-sm text-ink-3">
          {items.map((item, index) => {
            const last = index === items.length - 1;
            return (
              <li key={item.href} className="flex min-w-0 items-center gap-x-1">
                {last ? (
                  <span
                    aria-current="page"
                    className="truncate font-semibold text-ink-2"
                  >
                    {item.name}
                  </span>
                ) : (
                  <Link
                    href={item.href}
                    className="focus-ring inline-flex min-h-9 items-center rounded-md px-1 font-medium text-brand hover:underline"
                  >
                    {item.name}
                  </Link>
                )}
                {!last && (
                  <ChevronRight
                    className="h-3.5 w-3.5 shrink-0 text-ink-3"
                    aria-hidden="true"
                  />
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}

export default async function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  const lang = await getLang();
  return <BreadcrumbList items={items} lang={lang} />;
}
