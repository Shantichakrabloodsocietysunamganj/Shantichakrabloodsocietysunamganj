"use client";

import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { useTr } from "@/lib/useLang";

/**
 * "Admin only" gate shown by every `/admin/*` page when the session is not an
 * admin. Previously each of ~16 pages carried its own copy of the same block,
 * including a 🛡️ emoji as the illustration — so one wording change meant
 * editing sixteen files, and the emoji drew differently on every OS.
 */
export default function AdminGate() {
  const { t: tx } = useTr();
  return (
    <div className="py-16 text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-2 text-ink-3">
        <ShieldAlert className="h-6 w-6" strokeWidth={1.6} aria-hidden="true" />
      </span>
      <p className="mt-4 font-display text-ui-lg font-semibold text-ink">
        {tx("শুধু অ্যাডমিনদের জন্য।")}
      </p>
      <p className="mx-auto mt-1 max-w-sm text-ui-sm text-ink-3">
        {tx("এই পেজ দেখতে অ্যাডমিন হিসেবে লগইন করতে হবে।")}
      </p>
      <Link href="/" className="btn-outline mt-5">
        {tx("হোমে ফিরুন")}
      </Link>
    </div>
  );
}
