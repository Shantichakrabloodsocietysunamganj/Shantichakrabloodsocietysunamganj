"use client";
import { useEffect, useState } from "react";
import { useTr } from "@/lib/useLang";
import { getBrowserClient } from "@/lib/supabase/lazy";

const ACTIONS = ["donor_contact_grant", "donor_contact_revoke", "campaigns_permission_granted", "campaigns_permission_revoked", "donor_request_reviewer_grant", "donor_request_reviewer_revoke"];
type Event = { id: string; action: string; created_at: string };
export default function PermissionHistory() {
  const { en } = useTr();
  const [rows, setRows] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [revision, refresh] = useState(0);
  useEffect(() => {
    let active = true; setLoading(true); setFailed(false); setRows([]);
    (async () => {
      try {
        const db = await getBrowserClient();
        const { data, error } = await db.from("activity_logs").select("id, action, created_at").in("action", ACTIONS).order("created_at", { ascending: false }).order("id", { ascending: false }).limit(50);
        if (error || !Array.isArray(data)) throw new Error("Unavailable");
        if (active) setRows(data.filter(row => ACTIONS.includes(row.action)));
      } catch { if (active) setFailed(true); }
      finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [revision]);
  return <section className="space-y-3" aria-label={en ? "Permission change history" : "অনুমতি পরিবর্তনের ইতিহাস"}>
    <p className="text-sm text-ink-2">{en ? "Latest 50 visible grant/revoke events under your server-authorized access. Names, phone numbers, notes and target identities are not loaded. This is not a complete audit archive or a current-access decision; events may have expired under retention policy." : "সার্ভারে অনুমোদিত সর্বশেষ সর্বোচ্চ ৫০টি দৃশ্যমান অনুমতি দেওয়া/সরানোর ঘটনা। নাম, ফোন, নোট বা সংশ্লিষ্ট ব্যক্তির পরিচয় লোড হয় না। এটি পূর্ণ অডিট বা বর্তমান অনুমতির সিদ্ধান্ত নয়; সংরক্ষণ নীতি অনুযায়ী পুরোনো ঘটনা মুছে যেতে পারে।"}</p>
    <button type="button" className="btn-outline" disabled={loading} onClick={() => refresh(n => n+1)}>{en ? "Refresh history" : "ইতিহাস রিফ্রেশ করুন"}</button>
    {loading ? <p role="status">{en ? "Loading history…" : "ইতিহাস লোড হচ্ছে…"}</p> : failed ? <p role="alert">{en ? "History unavailable. Check access or retry." : "ইতিহাস পাওয়া যাচ্ছে না। অনুমতি যাচাই করুন বা আবার চেষ্টা করুন।"}</p> : rows.length === 0 ? <p role="status">{en ? "No visible events. This does not prove no permission changes occurred." : "দৃশ্যমান ঘটনা নেই। এর মানে কোনো অনুমতি বদলায়নি—এমন নয়।"}</p> : <ul className="divide-y divide-line">{rows.map(row => <li key={row.id} className="py-3 text-sm"><span className="font-mono">{row.action}</span><span className="ml-2 text-ink-2">{Number.isFinite(new Date(row.created_at).getTime()) ? new Date(row.created_at).toLocaleString(en ? "en-GB" : "bn-BD", { timeZone: "Asia/Dhaka", timeZoneName: "short" }) : "—"}</span></li>)}</ul>}
  </section>;
}
