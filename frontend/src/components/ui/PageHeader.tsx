import type { ReactNode } from "react";
import { HeroImage } from "./HeroImage";

/**
 * PageHeader — প্রতিটি পাবলিক পেজের একই রকম হেডার।
 * title / eyebrow / description / actions এক জায়গায়,
 * তাই পেজভেদে আলাদা `h1` লেখার দরকার নেই। Breadcrumb rendering ও schema
 * আলাদা `Breadcrumbs` component-এ রাখা হয়।
 * `image` দিলে ডানদিকে HeroImage (ছবি না থাকলে gradient প্যাটার্ন)।
 */
export default function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  tone = "app",
  align = "left",
  image,
  imageAlt,
  className = "",
  children,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  /** "app" = soft tinted panel · "plain" = no panel · "brand" = dark brand band */
  tone?: "app" | "plain" | "brand";
  align?: "left" | "center";
  /** হিরো ছবির URL (Cloudinary) — না দিলে gradient প্যাটার্ন দেখায়। */
  image?: string | null;
  imageAlt?: string;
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
        {image !== undefined && !centered && (
          <div className="mt-6">
            <HeroImage src={image} alt={imageAlt ?? ""} />
          </div>
        )}
      </div>
    </header>
  );
}
