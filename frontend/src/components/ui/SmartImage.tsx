"use client";

import Image from "next/image";
import type { CSSProperties } from "react";

/**
 * SmartImage — ভিউ-সিস্টেমের একমাত্র ছবি উপাদান।
 *
 * প্রতিটি ছবি `next/image` দিয়ে যায়, তাই:
 * - AVIF/WebP অপ্টিমাইজেশন (next.config `formats`)
 * - responsive `sizes` — ব্রাউজার কেবল প্রয়োজনীয় রেজোলিউশন ডাউনলোড করে
 * - `loading="lazy"` + `decoding="async"` — উপরের ছবি বাইপাস, নিচের ছবি ধীরে ধীরে
 * - `placeholder="blur"` — লোড হওয়ার সময় স্মুথ অনুভূতি
 *
 * প্যারামিটার:
 * - src        : ছবির URL (Cloudinary ইত্যাদি)
 * - alt        : অবশ্যই — স্ক্রিন-রিডার ও SEO জন্য
 * - sizes      : responsive sizes তারিখ (default: "100vw")
 * - className  : অবজেক্ট-ফিট স্টাইল (object-cover / object-contain)
 * - priority   : LCP ছবিতে true দিন (lazy বাতিল, immediate load)
 */
const BLUR_PLACEHOLDER =
  "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==";

export function SmartImage({
  src,
  alt,
  className = "",
  sizes = "100vw",
  priority = false,
  style,
  onError,
}: {
  src: string;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
  style?: CSSProperties;
  /** ছবি লোড না হলে (নেটওয়ার্ক/সিডিএন বন্ধ) — কলার ফলব্যাক দেখাতে পারে। */
  onError?: () => void;
}) {
  return (
    <Image
      src={src}
      alt={alt}
      fill
      priority={priority}
      sizes={sizes}
      placeholder="blur"
      blurDataURL={BLUR_PLACEHOLDER}
      className={className}
      style={style}
      onError={onError}
    />
  );
}

export default SmartImage;
