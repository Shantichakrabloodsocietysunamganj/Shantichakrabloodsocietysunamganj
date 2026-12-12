import { GridSkeleton } from "@/components/ui/Skeleton";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

// =============================================================
// ড্যাশবোর্ডের রুট লোডিং অবস্থা।
//
// আগে `src/app/dashboard/`-এ কোনো `loading.tsx` ছিল না। ব্যবহারকারী
// যেকোনো ড্যাশবোর্ড লিংকে চাপ দিলে পরের পেজের HTML আসা পর্যন্ত
// আগের পেজটাই জমে থাকত — অ্যাপে যেখানে তাৎক্ষণিক প্রতিক্রিয়া আশা করা
// হয়, সেখানে মনে হত ক্লিক কাজ করেনি।
//
// এখন নেভিগেশনের সঙ্গে সঙ্গে shell-এর ভেতরে skeleton দেখায়।
// =============================================================
export default async function DashboardLoading() {
  const lang = await getLang();
  return (
    <div className="space-y-5" role="status" aria-label={tr("ড্যাশবোর্ড লোড হচ্ছে", lang)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <div className="h-7 w-48 animate-pulse rounded-lg bg-surface-2" />
          <div className="h-4 w-64 animate-pulse rounded bg-surface-2" />
        </div>
        <div className="h-10 w-28 animate-pulse rounded-xl bg-surface-2" />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="card h-24 animate-pulse" />
        ))}
      </div>
      <GridSkeleton count={4} />
      <span className="sr-only">{tr("লোড হচ্ছে…", lang)}</span>
    </div>
  );
}
