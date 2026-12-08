export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />;
}

/** একটি কার্ডের আকৃতি (তালিকা/গ্রিডে পুনঃব্যবহারযোগ্য) */
export function CardSkeleton() {
  return (
    <div className="rounded-3xl border border-line bg-surface p-4 shadow-xs">
      <div className="flex items-center gap-3">
        <Skeleton className="h-12 w-12 rounded-2xl" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3.5 w-2/3" />
          <Skeleton className="h-3 w-1/3" />
        </div>
        <Skeleton className="h-8 w-12 rounded-lg" />
      </div>
      <Skeleton className="mt-4 h-3 w-full" />
      <Skeleton className="mt-2 h-3 w-4/5" />
      <div className="mt-5 flex gap-2 border-t border-line pt-3">
        <Skeleton className="h-9 flex-1 rounded-xl" />
        <Skeleton className="h-9 w-20 rounded-xl" />
      </div>
    </div>
  );
}

/** ব্যাকওয়ার্ড-কম্প্যাট: admin/dashboard/notifications এই নামটিই ব্যবহার করে */
export function GridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-live="polite">
      {Array.from({ length: count }).map((_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  );
}

/** কার্ড গ্রিডের জন্য প্রস্তুত স্কেলেটন (তালিকা লোড হওয়ার সময়) */
export function CardGridSkeleton({
  count = 6,
  className = "",
}: {
  count?: number;
  className?: string;
}) {
  return (
    <div
      className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-3 ${className}`}
      aria-busy="true"
      aria-live="polite"
    >
      {Array.from({ length: count }).map((_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  );
}

/** পেজ-লেভেল লোডিং: হেডার + কনটেন্টের আকার ধরে রাখে, তাই layout লাফায় না */
export function PageSkeleton() {
  return (
    <div className="container-page py-8" aria-busy="true" aria-live="polite">
      <Skeleton className="h-3 w-40" />
      <Skeleton className="mt-4 h-8 w-72 max-w-full" />
      <Skeleton className="mt-3 h-4 w-full max-w-xl" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-2xl" />
        ))}
      </div>
      <CardGridSkeleton className="mt-8" count={6} />
    </div>
  );
}

export default Skeleton;
