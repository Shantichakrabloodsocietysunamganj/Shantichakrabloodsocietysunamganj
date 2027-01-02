import Link from "next/link";
import { Card } from "@/components/ui/Card";

export type NotificationRowItem = {
  id: string;
  title: string;
  body: string | null;
  link: string | null;
  is_read: boolean;
  created_at: string;
};

/**
 * NotificationItem — একটা বিজ্ঞপ্তির সারি (Phase 8 component
 * standardization: notifications page থেকে verbatim extraction)।
 */
export default function NotificationItem({
  n,
  lang,
  tx,
  onOpen,
}: {
  n: NotificationRowItem;
  lang: string;
  tx: (s: string) => string;
  onOpen: (id: string) => void;
}) {
  return (
    <Card
                            className={`p-5 ${n.is_read ? "opacity-70" : "ring-1 ring-brand-200"}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  {n.link ? (
                    <Link
                      href={n.link}
                      onClick={() => void onOpen(n.id)}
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
  );
}
