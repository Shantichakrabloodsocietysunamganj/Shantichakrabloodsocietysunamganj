import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

// অ্যাডমিন প্যানেলের রুট লোডিং অবস্থা — আগে ছিল না, তাই মডিউল বদলালে
// আগের পেজটাই জমে থাকত। এখন shell-এর ভেতরে skeleton দেখায়।
export default async function AdminLoading() {
  const lang = await getLang();
  return (
    <div className="space-y-5" role="status" aria-label={tr("অ্যাডমিন প্যানেল লোড হচ্ছে", lang)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <div className="h-7 w-44 animate-pulse rounded-lg bg-surface-2" />
          <div className="h-4 w-60 animate-pulse rounded bg-surface-2" />
        </div>
        <div className="h-10 w-24 animate-pulse rounded-xl bg-surface-2" />
      </div>

      {/* পরিসংখ্যান কার্ড */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="card h-24 animate-pulse" />
        ))}
      </div>

      {/* তালিকা/টেবিলের জায়গা */}
      <div className="card divide-y divide-line overflow-hidden dark:divide-white/10">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="flex items-center gap-3 px-4 py-3">
            <div className="h-10 w-10 shrink-0 animate-pulse rounded-xl bg-surface-2" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-1/3 animate-pulse rounded bg-surface-2" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-surface-2" />
            </div>
          </div>
        ))}
      </div>
      <span className="sr-only">{tr("লোড হচ্ছে…", lang)}</span>
    </div>
  );
}
