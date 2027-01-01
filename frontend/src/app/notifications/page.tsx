"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/lazy";
import { GridSkeleton } from "@/components/ui/Skeleton";
import { Card } from "@/components/ui/Card";
import { useTr } from "@/lib/useLang";
import { BellOff } from "lucide-react";

export default function NotificationsPage() {
  const { t: tx, lang } = useTr();
  const [pageSize, setPageSize] = useState(50);
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<any[]>([]);

  const load = useCallback(async () => {
    const supabase = await getBrowserClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }
    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .order("id").limit(pageSize);
    setFailed(Boolean(error));
    setItems(data ?? []);
    setLoading(false);
  }, [router, pageSize]);

  useEffect(() => {
    load();
  }, [load]);

  const markOne = async (id: string) => {
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    const supabase = await getBrowserClient();
    await supabase.from("notifications").update({ is_read: true }).eq("id", id);
  };

  const markAll = async () => {
    const supabase = await getBrowserClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", user.id)
      .eq("is_read", false);
    if (error) return setFailed(true);
    load();
  };

  return (
    <div className="container-page py-10">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-extrabold tracking-tight text-ink">
            <Bell className="h-6 w-6 text-brand" /> {tx("বিজ্ঞপ্তি")}
          </h1>
          <p className="text-sm text-ink-2">
            {tx("আপনার সাম্প্রতিক নোটিফিকেশন।")}
          </p>
        </div>
        <Link href="/profile" className="btn-outline min-h-11">
          {tx("Notification settings")}
        </Link>
        {!failed && !loading && items.some((i) => !i.is_read) && (
          <button onClick={markAll} className="btn-outline">
            {tx("সব পঠিত হিসেবে চিহ্নিত করুন")}
          </button>
        )}
      </header>

      {failed ? (
        <div role="alert">
          <p>{lang === "en" ? "Notifications could not be updated." : "বিজ্ঞপ্তি আপডেট করা যায়নি।"}</p>
          <button type="button" className="btn-outline mt-3" onClick={load}>{lang === "en" ? "Reload" : "আবার দেখুন"}</button>
        </div>
      ) : loading ? (
        <GridSkeleton count={2} />
      ) : items.length === 0 ? (
        <Card className="p-12 text-center">
          <BellOff className="mx-auto mb-3 h-10 w-10 text-ink-3" aria-hidden />
          <p className="mt-2 font-medium text-ink">
            {tx("কোনো নোটিফিকেশন নেই")}
          </p>
          <Link href="/" className="btn-outline mt-4">
            {tx("হোমে যান")}
          </Link>
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <Card
              key={n.id}
              className={`p-5 ${n.is_read ? "opacity-70" : "ring-1 ring-brand-200"}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  {n.link ? (
                    <Link
                      href={n.link}
                      onClick={() => void markOne(n.id)}
                      className="font-semibold text-ink hover:text-brand hover:underline"
                    >
                      {n.title}
                    </Link>
                  ) : (
                    <p className="font-semibold text-ink">{n.title}</p>
                  )}
                  {n.body && (
                    <p className="mt-1 break-words text-sm text-ink-2">{n.body}</p>
                  )}
                  <p className="mt-1.5 text-xs text-ink-3">
                    {new Intl.DateTimeFormat(lang === "en" ? "en-US" : "bn-BD", {
                      day: "numeric",
                      month: "short",
                      hour: "numeric",
                      minute: "2-digit",
                      timeZone: "Asia/Dhaka",
                    }).format(new Date(n.created_at))}
                    {n.link ? ` · ${tx("Tap the title to open")}` : ""}
                  </p>
                </div>
                {!n.is_read && (
                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand-600" />
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
      {items.length === pageSize && pageSize < 1000 && (
        <button type="button" className="btn-outline mt-4 min-h-11" onClick={() => setPageSize(n => n + 50)}>
          {lang === "en" ? "Load older records" : "পুরোনো রেকর্ড দেখুন"}
        </button>
      )}
    </div>
  );
}
