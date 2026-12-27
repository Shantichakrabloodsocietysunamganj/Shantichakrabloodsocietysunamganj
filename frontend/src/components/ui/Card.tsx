import { createElement, type ElementType, type ReactNode } from "react";

/**
 * Card — ভিউ-সিস্টেমের অ্যাটমিক স্যুইস।
 *
 * একটি কার্ডের রূপ সব পেজে একই থাকবে: surface, line, radius, shadow
 * সবগুলো semantic token থেকে আসে। প্রতিটি পেজ নিজে নিজে কার্ড
 * markup বানাবে না — এটিই একমাত্র সত্যের উৎস।
 *
 * variant:
 * - default    : স্ট্যান্ডার্ড কার্ড (border + soft shadow)
 * - flat       : স্বাভাবিক বোর্ডার, shadow তাড়ানো
 * - elevated   : উল্লেখযোগ্য উপস্থিতি (stronger shadow, hover lift)
 * - interactive: খোলা উপাদান (hover lift + pointer cursor)
 *
 * `as` — semantic tag: article / section / li ইত্যাদি দিতে পারেন
 * (উদাহরণ: কার্ড-হিসেবে article, SEO/a11y জন্য)।
 */
export type CardVariant = "default" | "flat" | "elevated" | "interactive";

const VARIANT: Record<CardVariant, string> = {
  default: "card",
  flat: "card-flat",
  elevated: "card shadow-card-hover",
  interactive: "card-hover cursor-pointer",
};

export function Card({
  variant = "default",
  as: Tag = "div",
  className = "",
  children,
  ...props
}: {
  variant?: CardVariant;
  /** semantic element — "div" (default), "article", "section", "li" … */
  as?: ElementType;
  className?: string;
  children: ReactNode;
} & React.HTMLAttributes<HTMLElement> & { href?: string; type?: string; noValidate?: boolean; target?: string }) {
  return createElement(
    Tag,
    { className: `${VARIANT[variant]} ${className}`, ...props },
    children,
  );
}

/**
 * CardHeader — কার্ডের উপরের অংশ: icon + title + subtitle + action এক জায়গায়।
 * প্রতিটি কার্ডের শিরোনাম একই দেখতে পারেন।
 */
export function CardHeader({
  icon,
  title,
  subtitle,
  action,
  align = "between",
  titleAs = "p",
  className = "",
}: {
  icon?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  align?: "between" | "start";
  /** title-এর semantic tag — card অধিক শিরোনামের জন্য "h3" দিন। */
  titleAs?: ElementType;
  className?: string;
}) {
  const TitleTag = titleAs;
  return (
    <div
      className={`flex items-start gap-3 px-5 pt-5 ${
        align === "between" ? "justify-between" : "justify-start"
      } ${className}`}
    >
      <div className="flex min-w-0 items-start gap-3">
        {icon && (
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-tint text-brand">
            {icon}
          </span>
        )}
        <div className="min-w-0">
          <TitleTag className="font-display text-title-xs font-bold tracking-tight text-ink">
            {title}
          </TitleTag>
          {subtitle && (
            <p className="mt-0.5 text-ui-xs text-ink-3 sm:text-ui-sm">{subtitle}</p>
          )}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/**
 * CardBody — কার্ডের মাঝখানের অংশ, padding একই।
 */
export function CardBody({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`px-5 pb-5 pt-2 ${className}`}>{children}</div>;
}

/**
 * CardFooter — কার্ডের নিচের অংশ (divider + actions)।
 */
export function CardFooter({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex items-center gap-2 border-t border-line px-5 py-3.5 ${className}`}>
      {children}
    </div>
  );
}

export default Card;
