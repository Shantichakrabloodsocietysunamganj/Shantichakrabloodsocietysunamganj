"use client";

import { useState } from "react";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { Card } from "@/components/ui/Card";
import { roleLabelBn } from "@/lib/roles";
import { useTr } from "@/lib/useLang";
import { dbErrorMessage } from "@/lib/dbError";
import { getBrowserClient } from "@/lib/supabase/lazy";

type Access = {
  user_id: string;
  full_name: string | null;
  role: string;
  has_grant: boolean;
  expires_at: string | null;
  role_access: boolean;
};

export default function CampaignAccess() {
  const { en, lang, t } = useTr();
  const confirm = useConfirm();
  const [rows, setRows] = useState<Access[]>([]);
  const [busy, setBusy] = useState(false);
  const [days, setDays] = useState(30);
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  async function refresh() {
    setBusy(true);
    setRows([]);
    setMessage("");
    try {
      const db = await getBrowserClient();
      const { data, error } = await db.rpc("list_campaigns_permissions");
      if (error) return setMessage(dbErrorMessage(error, lang));
      setRows(data ?? []);
    } catch {
      setMessage(en ? "Unable to load access records." : "অনুমতির তথ্য লোড করা যায়নি।");
    } finally { setBusy(false); }
  }

  async function change(row: Access) {
    if (busy || (row.role_access && !row.has_grant)) return;
    const grant = !row.has_grant;
    const label = grant ? (en ? `Grant for ${days} days` : `${days} দিনের জন্য অনুমতি দিন`) : (en ? "Revoke individual access" : "ব্যক্তিগত অনুমতি বাতিল করুন");
    if (!await confirm({
      title: `${label} — ${row.full_name || row.user_id}`,
      description: en ? "Campaign and roster management only. Role permissions will not change." : "শুধু ক্যাম্পেইন ও সংশ্লিষ্ট দাতা তালিকা পরিচালনার অনুমতি। রোলের অনুমতি পরিবর্তন হবে না।",
      tone: grant ? "default" : "danger", confirmLabel: label,
    })) return;
    setBusy(true);
    try {
      const db = await getBrowserClient();
      const { data, error } = await db.rpc("grant_campaigns_permission", {
        p_user_id: row.user_id, p_grant: grant, p_days: days, p_note: null,
      });
      if (error) return setMessage(dbErrorMessage(error, lang));
      if (data !== true) throw new Error();
      await refresh();
    } catch {
      setMessage(en ? "Change not confirmed. Reload before retrying." : "পরিবর্তন নিশ্চিত হয়নি। আবার চেষ্টা করার আগে তালিকা রিফ্রেশ করুন।");
    } finally { setBusy(false); }
  }

  const visible = rows.filter(r => (r.full_name || r.user_id).toLowerCase().includes(query.trim().toLowerCase()));
  return <Card as="details" className="p-4" onToggle={event => { if ((event.currentTarget as HTMLDetailsElement).open) void refresh(); }}>
    <summary className="cursor-pointer font-semibold">{en ? "Campaign access" : "ক্যাম্পেইন পরিচালনার অনুমতি"}</summary>
    <div className="my-4 flex flex-wrap items-center gap-3">
      <input className="input min-w-0 flex-1 basis-48" aria-label={en ? "Search members" : "সদস্য খুঁজুন"} placeholder={en ? "Search members" : "সদস্য খুঁজুন"} value={query} onChange={e => setQuery(e.target.value)} />
      <label className="flex items-center gap-2 text-sm">{en ? "Duration" : "মেয়াদ"}
        <select className="input w-auto" disabled={busy} value={days} onChange={e => setDays(Number(e.target.value))}>
          {[7,30,90,180,365].map(n => <option key={n} value={n}>{n} {en ? "days" : "দিন"}</option>)}
        </select>
      </label>
      <button className="btn-outline btn-sm" disabled={busy} onClick={refresh}>{en ? "Refresh" : "রিফ্রেশ"}</button>
    </div>
    {message && <p role="alert" className="text-blood">{message}</p>}
    {busy && <p role="status">{t("লোড হচ্ছে…")}</p>}
    {!busy && !message && !visible.length && <p>{t("কিছু পাওয়া যায়নি")}</p>}
    {visible.map(row => <div key={row.user_id} className="flex flex-wrap items-center justify-between gap-2 border-t border-line py-3">
      <div className="min-w-0 break-words text-sm">
        <strong>{row.full_name || row.user_id}</strong> · {t(roleLabelBn(row.role))}
        {row.role_access && <p>{en ? "Included in role" : "রোল অনুযায়ী অনুমোদিত"}</p>}
        {row.has_grant && <p>{en ? "Individual grant" : "ব্যক্তিগত অনুমতি"} {row.expires_at && new Date(row.expires_at).toLocaleString(en ? 'en-GB' : 'bn-BD', {timeZone:'Asia/Dhaka', timeZoneName:'short'})}</p>}
      </div>
      {(!row.role_access || row.has_grant) && <button disabled={busy} className="btn-outline min-h-11 text-sm" onClick={() => change(row)}>
        {row.has_grant ? (en ? "Revoke grant" : "ব্যক্তিগত অনুমতি বাতিল") : (en ? "Grant access" : "অনুমতি দিন")}
      </button>}
    </div>)}
  </Card>;
}
