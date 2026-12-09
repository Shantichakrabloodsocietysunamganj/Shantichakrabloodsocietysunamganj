import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";

export type Crumb = { name: string; href?: string };

/**
 * PageHeader — প্রতিটি পাবলিক পেজের একই রকম হেডার।
 * title / eyebrow / description / actions / breadcrumb এক জায়গায়,
 * তাই পেজভেদে আলাদা `h1` লেখার দরকার নেই এবং SEO-র breadcrumb schema-র
 * সঙ্গে দৃশ্যমান breadcrumb সবসময় মিলে যায়।
 */
export default function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  breadcrumbs,
  tone = "app",
  align = "left",
  className = "",
  children,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  breadcrumbs?: Crumb[];
  /** "app" = soft tinted panel · "plain" = no panel · "brand" = dark brand band */
  tone?: "app" | "plain" | "brand";
  align?: "left" | "center";
  className?: string;
  children?: ReactNode;
}) {
  const centered = align === "center";

  const shell =
    tone === "brand"
      ? "bg-brand-gradient text-white"
      : tone === "app"
        ? "border-b border-line bg-app-hero"
        : "";

  return (
    <header className={`${shell} ${className}`}>
      <div className="container-page pb-8 pt-6 sm:pb-10 sm:pt-8">
        {breadcrumbs && breadcrumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="mb-4">
            <ol
              className={`flex flex-wrap items-center gap-1 text-ui-xs font-medium ${
                tone === "brand" ? "text-white/70" : "text-ink-3"
              }`}
            >
              {breadcrumbs.map((c, i) => {
                const last = i === breadcrumbs.length - 1;
                return (
                  <li key={`${c.name}-${i}`} className="flex items-center gap-1">
                    {c.href && !last ? (
                      <Link
                        href={c.href}
                        className={`rounded px-1 py-0.5 transition-colors hover:underline ${
                          tone === "brand" ? "hover:text-white" : "hover:text-brand"
                        }`}
                      >
                        {c.name}
                      </Link>
                    ) : (
                      <span
                        aria-current={last ? "page" : undefined}
                        className={tone === "brand" ? "text-white" : "text-ink-2"}
                      >
                        {c.name}
                      </span>
                    )}
                    {!last && (
                      <ChevronRight className="h-3 w-3 shrink-0 opacity-50" aria-hidden="true" />
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>
        )}

        <div
          className={`flex flex-col gap-5 ${
            centered ? "items-center text-center" : "sm:flex-row sm:items-end sm:justify-between"
          }`}
        >
          <div className={`min-w-0 ${centered ? "max-w-2xl" : "max-w-2xl"}`}>
            {eyebrow && (
              <div className={centered ? "flex justify-center" : ""}>
                {typeof eyebrow === "string" ? (
                  <span
                    className={
                      tone === "brand"
                        ? "inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-ui-xs font-semibold text-white ring-1 ring-white/25"
                        : "eyebrow"
                    }
                  >
                    {eyebrow}
                  </span>
                ) : (
                  eyebrow
                )}
              </div>
            )}
            <h1
              className={`page-title mt-3 ${tone === "brand" ? "text-white" : ""} ${
                centered ? "mx-auto" : ""
              }`}
            >
              {title}
            </h1>
            {description && (
              <p
                className={`mt-2.5 text-ui-base ${
                  tone === "brand" ? "text-white/80" : "text-ink-2"
                } ${centered ? "mx-auto" : ""}`}
              >
                {description}
              </p>
            )}
            {children}
          </div>

          {actions && (
            <div
              className={`flex shrink-0 flex-wrap items-center gap-2 ${
                centered ? "justify-center" : "sm:justify-end"
              }`}
            >
              {actions}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
