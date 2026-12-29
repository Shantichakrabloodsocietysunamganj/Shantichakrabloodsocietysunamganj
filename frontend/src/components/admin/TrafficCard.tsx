"use client";

/**
 * অ্যাডমিন ড্যাশবোর্ডে সাইটের ভিড় — কুকি বা Google Analytics ছাড়া।
 *
 * ডেটা আসে `traffic_summary()` RPC থেকে (শুধু `is_admin()`-এ চলে)। সংখ্যাগুলো
 * "পেজ কতবার খোলা হলো" — আলাদা মানুষ কতজন তা নয়, কারণ কোনো শনাক্তকারী রাখা
 * হয় না। তাই এটিকে প্রবণতা (trend) হিসেবে দেখানো হয়, নির্ভুল জনসংখ্যা নয়।
 */

import { useEffect, useState } from "react";
import { Card, CardBody } from "@/components/ui/Card";
import { StatusLine } from "@/components/ui/StatusLine";
import { useTr } from "@/lib/useLang";
import { num } from "@/lib/format";
import { isAdminRole } from "@/lib/roles";

type PathRow = { path: string; hits: number };

type Summary = {
  today_hits: number;
  week_hits: number;
  prev_week_hits: number;
  request_form_opens: number;
  requests_created: number;
  top_paths: PathRow[] | null;
};

/** শতকরা পরিবর্তন; আগের সপ্তাহ ০ হলে তুলনা দেখানো হয় না */
function delta(now: number, prev: number): number | null {
  if (prev <= 0) return null;
  return Math.round(((now - prev) / prev) * 100);
}

export default function TrafficCard({ role }: { role: string | null }) {
  const { t, lang } = useTr();
  const admin = isAdminRole(role);
  const [data, setData] = useState<Summary | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!admin) return;
    let alive = true;
    void (async () => {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const { data: rows, error } = await supabase.rpc("traffic_summary");
      if (!alive) return;
      const row = Array.isArray(rows) ? rows[0] : rows;
      if (error || !row) {
        setFailed(true);
        return;
      }
      setData(row as Summary);
    })().catch(() => {
      // চাঙ্ক লোড ব্যর্থ হলে কার্ডটি "পাওয়া যায়নি" দেখাবে, পেজ ভাঙবে না।
      if (alive) setFailed(true);
    });
    return () => {
      alive = false;
    };
  }, [admin]);

  if (!admin) return null;

  const paths = (data?.top_paths ?? []).filter((p) => p.hits > 0);
  const top = paths[0]?.hits ?? 0;
  const change = data ? delta(data.week_hits, data.prev_week_hits) : null;
  const conversion =
    data && data.request_form_opens > 0
      ? Math.min(100, Math.round((data.requests_created / data.request_form_opens) * 100))
      : null;

  return (
    <Card className="mt-6">
      <CardBody className="p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-semibold text-ink">{t("সাইটের ভিড় (কুকি ছাড়া)")}</h2>
          <p className="text-xs text-ink-3">
            {t("শুধু পেজ খোলার সংখ্যা — কাউকে শনাক্ত করা হয় না, কোনো কুকি নেই।")}
          </p>
        </div>

        {failed && (
          <div className="mt-3">
            <StatusLine kind="error">{t("ভিড়ের তথ্য আনা যায়নি।")}</StatusLine>
          </div>
        )}

        {!failed && data === null && (
          <p role="status" className="mt-3 text-sm text-ink-2">
            {t("লোড হচ্ছে…")}
          </p>
        )}

        {data && (
          <>
            <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
              <div>
                <dt className="text-sm text-ink-2">{t("আজ")}</dt>
                <dd className="font-display text-2xl font-extrabold text-ink">
                  {num(data.today_hits, lang)}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-ink-2">{t("গত ৭ দিন")}</dt>
                <dd className="font-display text-2xl font-extrabold text-ink">
                  {num(data.week_hits, lang)}
                  {change !== null && (
                    <span
                      className={`ml-2 align-middle text-xs font-semibold ${
                        change >= 0 ? "text-success" : "text-blood"
                      }`}
                    >
                      {change >= 0 ? "↑" : "↓"} {num(Math.abs(change), lang)}%
                    </span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-ink-2">{t("আগের ৭ দিন")}</dt>
                <dd className="font-display text-2xl font-extrabold text-ink-2">
                  {num(data.prev_week_hits, lang)}
                </dd>
              </div>
            </dl>

            {data.week_hits === 0 && (
              <p className="mt-3 text-sm text-ink-2">
                {t("এখনো কোনো তথ্য জমা হয়নি — বাইরে থেকে কেউ সাইট খুললেই এখানে গণনা শুরু হবে।")}
              </p>
            )}

            {paths.length > 0 && (
              <div className="mt-5">
                <h3 className="text-sm font-semibold text-ink">{t("সবচেয়ে বেশি খোলা পাতা (৭ দিন)")}</h3>
                <ul className="mt-2 space-y-1.5">
                  {paths.map((p) => (
                    <li key={p.path} className="flex items-center gap-3 text-sm">
                      <span className="w-40 shrink-0 truncate font-mono text-xs text-ink-2" title={p.path}>
                        {p.path}
                      </span>
                      <span
                        aria-hidden
                        className="h-2 rounded-full bg-brand-600/70"
                        style={{ width: `${top > 0 ? Math.max(4, (p.hits / top) * 100) : 0}%`, maxWidth: "55%" }}
                      />
                      <span className="font-semibold text-ink">{num(p.hits, lang)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <p className="mt-5 rounded-lg bg-surface-2 px-3 py-2 text-sm text-ink-2">
              {t("অনুরোধ ফর্ম খোলা")}: <strong className="text-ink">{num(data.request_form_opens, lang)}</strong>
              {" · "}
              {t("অনুরোধ জমা")}: <strong className="text-ink">{num(data.requests_created, lang)}</strong>
              {conversion !== null && (
                <>
                  {" · "}
                  {t("রূপান্তর")}: <strong className="text-ink">{num(conversion, lang)}%</strong>
                </>
              )}
            </p>
          </>
        )}
      </CardBody>
    </Card>
  );
}
