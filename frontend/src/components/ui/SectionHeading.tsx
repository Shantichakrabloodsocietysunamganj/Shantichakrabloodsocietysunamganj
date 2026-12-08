import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";

/**
 * SectionHeading — পেজের প্রতিটি সেকশনের একই রকম শিরোনাম।
 * `align="left"` ডিফল্ট (app-style), চাইলে center.
 * ডুপ্লিকেট `components/SectionHeading.tsx` মোছা হয়েছে।
 */
export default function SectionHeading({
  as: Heading = "h2",
  eyebrow,
  title,
  subtitle,
  center = false,
  align,
  action,
  className = "",
  children,
}: {
  /** হেডিং স্তর — পেজের প্রধান শিরোনাম হলে `as="h1"` দিন (ডিফল্ট h2)। */
  as?: "h1" | "h2" | "h3";
  eyebrow?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  /** legacy prop — `align` থাকলে এটি উপেক্ষিত */
  center?: boolean;
  align?: "left" | "center";
  action?: { href: string; label: string };
  className?: string;
  children?: ReactNode;
}) {
  const isCenter = (align ?? (center ? "center" : "left")) === "center";

  return (
    <div
      className={`${isCenter ? "mx-auto max-w-2xl text-center" : "flex flex-wrap items-end justify-between gap-3"} ${className}`}
    >
      <div className={isCenter ? "" : "max-w-2xl"}>
        {eyebrow &&
          (typeof eyebrow === "string" ? <span className="eyebrow">{eyebrow}</span> : eyebrow)}
        <Heading className={`section-title ${eyebrow ? "mt-2.5" : ""}`}>{title}</Heading>
        {subtitle && (
          <p className={`mt-1.5 text-ui-base text-ink-2 ${isCenter ? "mx-auto" : ""}`}>
            {subtitle}
          </p>
        )}
        {children}
      </div>
      {action && (
        <Link href={action.href} className="btn-outline btn-sm shrink-0">
          {action.label}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}
