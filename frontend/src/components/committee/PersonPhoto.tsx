"use client";

import { useState } from "react";
import { SmartImage } from "@/components/ui/SmartImage";
import { initials } from "@/lib/committee";

/**
 * PersonPhoto — কমিটির ছবি, সাথে সর্বদা-কাজ-করা ফলব্যাক।
 *
 * কেন দরকার: `photo_url` থাকলেও ছবি নাও আসতে পারে (CDN বন্ধ, লিংক ভাঙা,
 * স্যান্ডবক্সে বাইরের নেটওয়ার্ক নেই)। তখন ফাঁকা ধূসর বাক্স বা ভাঙা-ছবি
 * আইকন দেখালে স্টেজ অসমাপ্ত লাগে। এখানে ছবি ব্যর্থ হলে নামের আদ্যক্ষর
 * বসে — একই ব্র্যান্ড-গ্রেডিয়েন্ট, তাই ৩ডি স্টেজের বাক্সগুলো সমান থাকে।
 */
export default function PersonPhoto({
  src,
  name,
  sizes,
  rounded = "rounded-[1.25rem]",
  size = "sm",
}: {
  src: string | null | undefined;
  name: string;
  sizes: string;
  rounded?: string;
  /** sm = তালিকা/টিজার, lg = স্টেজের বড় কার্ড */
  size?: "sm" | "lg";
}) {
  const [failed, setFailed] = useState(false);
  const showPhoto = Boolean(src) && !failed;

  return (
    <>
      {showPhoto ? (
        <SmartImage
          src={src as string}
          alt={name}
          sizes={sizes}
          className="object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <span
          aria-hidden="true"
          className={`relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-br from-brand-600 via-brand-700 to-brand-800 font-display font-bold tracking-tight text-white/95 ${rounded} ${
            size === "lg" ? "text-5xl" : "text-xl"
          }`}
        >
          {/* ভেতরের আলো — সমতল রঙের বদলে গভীরতা দেখা যায় */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_80%_at_50%_0%,rgba(255,255,255,0.28),transparent_60%)]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-white/20"
          />
          <span className="relative">{initials(name)}</span>
        </span>
      )}
    </>
  );
}
