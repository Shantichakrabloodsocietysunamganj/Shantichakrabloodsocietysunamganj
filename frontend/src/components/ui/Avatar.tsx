"use client";

import { SmartImage } from "./SmartImage";

/**
 * Avatar — নামের প্রথম অক্ষর বা ছবি।
 * ছবি না থাকলে initials (বাংলা/লাতিন দুটোই) — tint পটভূমিতে।
 * `size`: "sm" (32px) · "md" (40px) · "lg" (56px)।
 */
const SIZES: Record<string, string> = {
  sm: "h-8 w-8 text-ui-xs",
  md: "h-10 w-10 text-ui-sm",
  lg: "h-14 w-14 text-ui-base",
};

export function Avatar({
  name,
  src,
  size = "md",
  className = "",
}: {
  name: string;
  src?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const initial = (name?.trim()?.charAt(0) || "?").toUpperCase();
  if (src) {
    return (
      <span
        className={`relative inline-block shrink-0 overflow-hidden rounded-xl ${SIZES[size]} ${className}`}
        aria-hidden="true"
      >
        <SmartImage
          src={src}
          alt=""
          sizes="56px"
          className="object-cover"
        />
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-xl bg-tint font-bold text-brand ${SIZES[size]} ${className}`}
    >
      {initial}
    </span>
  );
}

export default Avatar;
