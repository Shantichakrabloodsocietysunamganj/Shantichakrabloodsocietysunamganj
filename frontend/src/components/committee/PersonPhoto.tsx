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
          className={`flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-50 to-brand-100 font-display font-bold tracking-tight text-brand-text dark:from-slate-800 dark:to-slate-900 ${rounded} ${
            size === "lg" ? "text-6xl" : "text-2xl"
          }`}
        >
          {initials(name)}
        </span>
      )}
    </>
  );
}
