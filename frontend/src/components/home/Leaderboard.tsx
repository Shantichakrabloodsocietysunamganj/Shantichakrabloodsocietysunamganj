"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import DonorCard from "@/components/DonorCard";
import type { PublicDonor } from "@/lib/types";
import type { Lang } from "@/lib/i18n";

/** Optional preview sourced only from the donor's consent-scoped public view. */
export default function PublicDonorPreview({ lang }: { lang: Lang }) {
  const supabase = createClient();
  const [items, setItems] = useState<PublicDonor[]>([]);
  const [loading, setLoading] = useState(true);
  const en = lang === "en";

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data, error } = await supabase
          .from("public_donors")
          .select("id, full_name, blood_group, district, upazila")
          .order("full_name", { ascending: true })
          .limit(6);
        if (error) throw error;
        if (!cancelled) setItems((data ?? []) as PublicDonor[]);
      } catch {
        if (!cancelled) setItems([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [supabase]);

  if (loading) {
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="card h-24 animate-pulse" />
        ))}
      </div>
    );
  }
  if (items.length === 0) {
    return (
      <p className="text-center text-sm text-ink-3">
        {en
          ? "No donors have opted into the public directory yet."
          : "এখনো কেউ প্রকাশ্য দাতা তালিকায় সম্মতি দেননি।"}
      </p>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((donor) => (
        <DonorCard key={donor.id} donor={donor} lang={lang} />
      ))}
    </div>
  );
}
