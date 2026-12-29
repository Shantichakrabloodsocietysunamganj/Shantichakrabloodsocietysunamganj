"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useTr } from "@/lib/useLang";
import { numLocaleOf } from "@/lib/format";

// জরুরি রক্তের অনুরোধ থাকলে উপরে পালসিং ব্যানার দেখায় — এখন রিয়েল-টাইম
export default function EmergencyBanner() {
  const { t: tx, lang } = useTr();
  const supabase = useMemo(() => createClient(), []);
  const [count, setCount] = useState(0);
  const [show, setShow] = useState(false);
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        // Safe-view count only — the base-table realtime subscription was
        // removed because it delivered raw request rows to every client.
        const { count: c } = await supabase
          .from("public_blood_requests")
          .select("id", { count: "exact", head: true })
          .in("status", ["pending", "approved"])
          .gte("needed_date", new Date().toISOString().slice(0, 10));
        setCount(c ?? 0);
        setShow(!!c && c > 0);
      } catch {
        /* ignore */
      }
    };
    load();

    const id = setInterval(load, 60000);
    return () => {
      clearInterval(id);
    };
  }, [supabase]);

  if (!show) return null;

  return (
    <Link
      href="/requests"
      // The banner lives in normal document flow (right under the sticky
      // navbar), so it scrolls away with the page instead of staying pinned
      // over the viewport. z-nav keeps it in the same layer family as the
      // navbar, whose mobile menu panel then paints above it.
      className={`relative z-nav flex min-h-12 items-center justify-center gap-2 px-4 py-2 text-center text-sm font-bold text-white shadow-md transition-all ${
        flash ? "bg-blood-700 animate-pulse" : "bg-blood-600 hover:bg-blood-700"
      }`}
    >
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-surface opacity-75" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-surface" />
      </span>
      {count.toLocaleString(numLocaleOf(lang))} {tx("request records are marked active on this site — view →")}
    </Link>
  );
}
