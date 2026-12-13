"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useTr } from "@/lib/useLang";
import { BLOOD_GROUPS, DISTRICTS, upazilasOf } from "@/data/constants";
import { isValidBdPhone, normalizeBdPhone } from "@/lib/phone";
import { useToast } from "@/components/Toast";
import { CalendarDays, Check, LockKeyhole, Plus, Users } from "lucide-react";

type Campaign = { id: string; title: string; description: string | null; location: string | null; starts_at: string; ends_at: string; status: string };
type Roster = { id: string; campaign_id: string | null; organization_id: string | null; full_name: string; phone: string; blood_group: string; district: string; upazila: string; created_at: string };
type ContactRequest = { id: string; roster_id: string; donor_name: string; blood_group: string; requester_id: string; requester_name: string | null; requester_phone: string | null; request_message: string | null; status: string; created_at: string };
type Permission = { user_id: string; full_name: string | null; role: string; has_grant: boolean; expires_at: string | null; role_access: boolean };
type Partner = { id: string; name: string };
const localInput = (date?: string) => date ? new Date(new Date(date).getTime() - new Date(date).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "";

export default function AdminCampaignsPage() {
  const { t, lang } = useTr();
  const supabase = useMemo(() => createClient(), []);
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [allowed, setAllowed] = useState(false);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [rosters, setRosters] = useState<Roster[]>([]);
  const [requests, setRequests] = useState<ContactRequest[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [canManageMembers, setCanManageMembers] = useState(false);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [showCampaignForm, setShowCampaignForm] = useState(false);
  const [editing, setEditing] = useState<Campaign | null>(null);
  const [saving, setSaving] = useState(false);
  const [campaignForm, setCampaignForm] = useState({ title: "", description: "", location: "", starts_at: "", ends_at: "", status: "scheduled" });
  const [donorForm, setDonorForm] = useState({ campaign_id: "", organization_id: "", full_name: "", phone: "", blood_group: "", district: DISTRICTS[0] ?? "সুনামগঞ্জ", upazila: "", consent: false });
  const [permissionSearch, setPermissionSearch] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) { setLoading(false); return; }
    const { data: allowedData, error: authError } = await supabase.rpc("has_permission", { p_permission_key: "campaigns.manage", p_org_id: null });
    setAllowed(!authError && allowedData === true);
    if (authError || !allowedData) { setLoading(false); return; }
    const [c, d, r, o, p] = await Promise.all([
      supabase.from("campaigns").select("id,title,description:details,location:venue,starts_at,ends_at,status").is("deleted_at", null).order("starts_at", { ascending: false }),
      supabase.rpc("list_campaign_donors_private"),
      supabase.rpc("list_campaign_contact_requests"),
      supabase.from("public_partner_organizations").select("id,name").order("name"),
      supabase.rpc("list_campaigns_permissions"),
    ]);
    setCampaigns((c.data ?? []) as Campaign[]);
    setRosters((d.data ?? []) as Roster[]);
    setRequests((r.data ?? []) as ContactRequest[]);
    setPartners((o.data ?? []) as Partner[]);
    setPermissions((p.data ?? []) as Permission[]);
    setCanManageMembers(!p.error);
    setLoading(false);
  }, [supabase]);

  useEffect(() => { void load(); }, [load]);

  const resetCampaign = () => {
    setEditing(null);
    setCampaignForm({ title: "", description: "", location: "", starts_at: "", ends_at: "", status: "scheduled" });
    setShowCampaignForm(false);
  };
  const editCampaign = (campaign: Campaign) => {
    setEditing(campaign);
    setCampaignForm({ title: campaign.title, description: campaign.description ?? "", location: campaign.location ?? "", starts_at: localInput(campaign.starts_at), ends_at: localInput(campaign.ends_at), status: campaign.status });
    setShowCampaignForm(true);
  };
  const saveCampaign = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    const { error } = await supabase.rpc("save_blood_campaign", {
      p_id: editing?.id ?? null, p_title: campaignForm.title, p_description: campaignForm.description || null,
      p_location: campaignForm.location || null, p_starts_at: new Date(campaignForm.starts_at).toISOString(),
      p_ends_at: new Date(campaignForm.ends_at).toISOString(), p_status: campaignForm.status,
    });
    setSaving(false);
    if (error) toast("error", t("ক্যাম্পেইন সংরক্ষণ করা যায়নি। সময় ও অনুমতি যাচাই করুন।"));
    else { toast("success", t("ক্যাম্পেইন সংরক্ষিত হয়েছে।")); resetCampaign(); await load(); }
  };
  const addDonor = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!isValidBdPhone(donorForm.phone) || !normalizeBdPhone(donorForm.phone)) {
      toast("error", t("সঠিক বাংলাদেশি মোবাইল নম্বর দিন।"));
      return;
    }
    const { error } = await supabase.rpc("add_campaign_donor", {
      p_campaign_id: donorForm.campaign_id || null, p_organization_id: donorForm.organization_id || null,
      p_full_name: donorForm.full_name.trim(), p_phone: normalizeBdPhone(donorForm.phone)!, p_blood_group: donorForm.blood_group,
      p_district: donorForm.district, p_upazila: donorForm.upazila, p_consent: donorForm.consent,
    });
    if (error) toast("error", t("তথ্য সংরক্ষণ করা যায়নি। প্রয়োজনীয় তথ্য ও সম্মতি যাচাই করুন।"));
    else {
      toast("success", t("দাতা তালিকায় যোগ হয়েছে।"));
      setDonorForm({ campaign_id: "", organization_id: "", full_name: "", phone: "", blood_group: "", district: DISTRICTS[0] ?? "সুনামগঞ্জ", upazila: "", consent: false });
      await load();
    }
  };
  const review = async (id: string, approve: boolean) => {
    const { error } = await supabase.rpc("review_campaign_contact_request", { p_request_id: id, p_approve: approve });
    if (error) toast("error", t("অনুরোধ হালনাগাদ করা যায়নি।")); else { toast("success", approve ? t("নম্বর দেখার অনুরোধ অনুমোদন হয়েছে।") : t("অনুরোধ প্রত্যাখ্যান হয়েছে।")); await load(); }
  };
  const grantPermission = async (userId: string, grant: boolean) => {
    const { error } = await supabase.rpc("grant_campaigns_permission", { p_user_id: userId, p_grant: grant, p_days: 90, p_note: "Campaign and roster access" });
    if (error) toast("error", t("অনুমতি পরিবর্তন করা যায়নি।")); else { toast("success", t("অনুমতি হালনাগাদ হয়েছে।")); await load(); }
  };
  const pendingRequests = requests.filter((r) => r.status === "pending");
  const filteredPermissions = permissions.filter((p) => `${p.full_name ?? ""} ${p.role}`.toLowerCase().includes(permissionSearch.toLowerCase()));

  if (loading) return <div className="card animate-pulse p-10 text-center">{t("লোড হচ্ছে…")}</div>;
  if (!allowed) return <div className="card p-8 text-center"><LockKeyhole className="mx-auto h-8 w-8 text-ink-3"/><h1 className="mt-3 text-xl font-bold">{t("ক্যাম্পেইন পরিচালনার অনুমতি নেই")}</h1><p className="mt-2 text-sm text-ink-2">{t("সভাপতি বা সাধারণ সম্পাদক অ্যাডমিন প্যানেল থেকে এই অনুমতি দিতে পারেন।")}</p></div>;

  return <div className="space-y-6">
    <header className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="font-display text-2xl font-extrabold text-ink">{t("ক্যাম্পেইন ও দাতা তালিকা")}</h1><p className="mt-1 text-sm text-ink-2">{t("সময় নির্ধারণ করুন, তালিকা সংরক্ষণ করুন এবং যোগাযোগের অনুরোধ পর্যালোচনা করুন।")}</p></div><button className="btn-primary btn-sm" onClick={() => { resetCampaign(); setShowCampaignForm(true); }}><Plus className="h-4 w-4"/>{t("নতুন ক্যাম্পেইন")}</button></header>

    {showCampaignForm && <form onSubmit={saveCampaign} className="card space-y-3 p-5">
      <h2 className="font-bold text-ink">{editing ? t("ক্যাম্পেইন সম্পাদনা") : t("ক্যাম্পেইনের সময়সূচি")}</h2>
      <div className="grid gap-3 sm:grid-cols-2"><input className="input" required minLength={2} maxLength={160} placeholder={t("ক্যাম্পেইনের নাম *")} value={campaignForm.title} onChange={(e) => setCampaignForm({ ...campaignForm, title: e.target.value })}/><input className="input" placeholder={t("স্থান")} value={campaignForm.location} onChange={(e) => setCampaignForm({ ...campaignForm, location: e.target.value })}/><label className="text-sm text-ink-2">{t("শুরু") }<input className="input mt-1" type="datetime-local" required value={campaignForm.starts_at} onChange={(e) => setCampaignForm({ ...campaignForm, starts_at: e.target.value })}/></label><label className="text-sm text-ink-2">{t("শেষ") }<input className="input mt-1" type="datetime-local" required min={campaignForm.starts_at || undefined} value={campaignForm.ends_at} onChange={(e) => setCampaignForm({ ...campaignForm, ends_at: e.target.value })}/></label></div>
      <textarea className="input" rows={3} placeholder={t("ক্যাম্পেইনের বিবরণ")} value={campaignForm.description} onChange={(e) => setCampaignForm({ ...campaignForm, description: e.target.value })}/>
      <select className="input" value={campaignForm.status} onChange={(e) => setCampaignForm({ ...campaignForm, status: e.target.value })}><option value="scheduled">{t("নির্ধারিত")}</option><option value="completed">{t("সম্পন্ন")}</option><option value="cancelled">{t("বাতিল")}</option></select>
      <div className="flex gap-2"><button className="btn-primary btn-sm" disabled={saving}>{saving ? t("সংরক্ষণ…") : t("সংরক্ষণ")}</button><button type="button" className="btn-outline btn-sm" onClick={resetCampaign}>{t("বাতিল")}</button></div>
    </form>}

    <section className="space-y-3"><h2 className="flex items-center gap-2 text-lg font-bold text-ink"><CalendarDays className="h-5 w-5 text-brand"/>{t("ক্যাম্পেইন সময়সূচি")}</h2>
      {campaigns.length ? <div className="grid gap-3 md:grid-cols-2">{campaigns.map((c) => { const now = Date.now(); const live = c.status === "scheduled" && new Date(c.starts_at).getTime() <= now && new Date(c.ends_at).getTime() > now; return <article key={c.id} className="card p-4"><div className="flex justify-between gap-3"><div><span className={`badge ${live ? "bg-success-50 text-success-700" : "bg-surface-2 text-ink-2"}`}>{live ? t("এখন চলছে") : c.status === "cancelled" ? t("বাতিল") : c.status === "completed" ? t("সম্পন্ন") : t("নির্ধারিত")}</span><h3 className="mt-2 font-bold text-ink">{c.title}</h3><p className="mt-1 text-xs text-ink-2">{new Date(c.starts_at).toLocaleString(lang === "en" ? "en-GB" : "bn-BD")} — {new Date(c.ends_at).toLocaleString(lang === "en" ? "en-GB" : "bn-BD")}</p>{c.location && <p className="text-sm text-ink-2">{c.location}</p>}{c.description && <p className="mt-2 text-sm text-ink-2">{c.description}</p>}</div><button className="btn-outline btn-sm h-fit" onClick={() => editCampaign(c)}>{t("সম্পাদনা")}</button></div></article>; })}</div> : <p className="card p-5 text-sm text-ink-3">{t("এখনো কোনো ক্যাম্পেইন নির্ধারিত হয়নি।")}</p>}
    </section>

    <section className="card space-y-4 p-5"><div><h2 className="flex items-center gap-2 text-lg font-bold text-ink"><Users className="h-5 w-5 text-brand"/>{t("দাতা তালিকায় যোগ করুন")}</h2><p className="text-sm text-ink-2">{t("ক্যাম্পেইন চলুক বা না চলুক, দাতার সম্মতি নিয়ে তথ্য যোগ করা যাবে।")}</p></div>
      <form onSubmit={addDonor} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><input required className="input" placeholder={t("দাতার নাম *")} value={donorForm.full_name} onChange={(e) => setDonorForm({ ...donorForm, full_name: e.target.value })}/><input required className="input" type="tel" maxLength={24} placeholder={t("মোবাইল নম্বর *")} value={donorForm.phone} onChange={(e) => setDonorForm({ ...donorForm, phone: e.target.value })}/><select required className="input" value={donorForm.blood_group} onChange={(e) => setDonorForm({ ...donorForm, blood_group: e.target.value })}><option value="">{t("রক্তের গ্রুপ *")}</option>{BLOOD_GROUPS.map((g) => <option key={g}>{g}</option>)}</select><select className="input" value={donorForm.campaign_id} onChange={(e) => setDonorForm({ ...donorForm, campaign_id: e.target.value })}><option value="">{t("কোনো ক্যাম্পেইন নয় / সাধারণ তালিকা")}</option>{campaigns.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select><select className="input" value={donorForm.organization_id} onChange={(e) => setDonorForm({ ...donorForm, organization_id: e.target.value })}><option value="">{t("শান্তিচক্র ব্লাড সোসাইটি")}</option>{partners.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select><select className="input" value={donorForm.district} onChange={(e) => setDonorForm({ ...donorForm, district: e.target.value as (typeof DISTRICTS)[number] })}>{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select><select required className="input" value={donorForm.upazila} onChange={(e) => setDonorForm({ ...donorForm, upazila: e.target.value })}><option value="">{t("উপজেলা *")}</option>{upazilasOf(donorForm.district).map((u) => <option key={u}>{u}</option>)}</select><label className="flex items-start gap-2 text-sm text-ink-2 sm:col-span-2 lg:col-span-3"><input required type="checkbox" checked={donorForm.consent} onChange={(e) => setDonorForm({ ...donorForm, consent: e.target.checked })}/><span>{t("দাতা তার নাম, রক্তের গ্রুপ ও এলাকা পাবলিক তালিকায় দেখাতে সম্মতি দিয়েছেন। ফোন নম্বর গোপন থাকবে।")}</span></label><button className="btn-primary btn-sm sm:col-span-2 lg:col-span-3"><Plus className="h-4 w-4"/>{t("দাতা যোগ করুন")}</button></form>
    </section>

    <section className="card p-5"><h2 className="text-lg font-bold text-ink">{t("নম্বর দেখার অনুরোধ")} <span className="badge ml-2">{pendingRequests.length}</span></h2><div className="mt-3 divide-y divide-line">{requests.length ? requests.map((r) => <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="font-semibold text-ink">{r.donor_name} · {r.blood_group} — {r.requester_name ?? t("সদস্য")}</p><p className="text-sm text-ink-2">{r.requester_phone ?? "—"}{r.request_message ? ` · ${r.request_message}` : ""}</p><p className="text-xs text-ink-3">{r.status === "pending" ? t("অপেক্ষমাণ") : r.status === "approved" ? t("অনুমোদিত") : t("প্রত্যাখ্যাত")}</p></div>{r.status === "pending" && <div className="flex gap-2"><button className="btn-primary btn-sm" onClick={() => void review(r.id,true)}><Check className="h-4 w-4"/>{t("অনুমোদন")}</button><button className="btn-outline btn-sm" onClick={() => void review(r.id,false)}>{t("প্রত্যাখ্যান")}</button></div>}</div>) : <p className="py-4 text-sm text-ink-3">{t("এখনো কোনো অনুরোধ আসেনি।")}</p>}</div></section>

    {canManageMembers && <section className="card p-5"><h2 className="text-lg font-bold text-ink">{t("ব্যক্তিভিত্তিক ক্যাম্পেইন অনুমতি")}</h2><p className="mt-1 text-sm text-ink-2">{t("সভাপতি/সাধারণ সম্পাদক সদস্যকে ৯০ দিনের জন্য অনুমতি দিতে বা বাতিল করতে পারবেন।")}</p><input className="input mt-3 max-w-md" placeholder={t("সদস্যের নাম বা পদ খুঁজুন")} value={permissionSearch} onChange={(e) => setPermissionSearch(e.target.value)}/><div className="mt-3 max-h-80 divide-y divide-line overflow-auto">{filteredPermissions.map((p) => <div key={p.user_id} className="flex items-center justify-between gap-3 py-2"><div><p className="font-semibold text-ink">{p.full_name ?? t("নাম নেই")}</p><p className="text-xs text-ink-3">{p.role}{p.has_grant && p.expires_at ? ` · ${t("মেয়াদ")}: ${new Date(p.expires_at).toLocaleDateString(lang === "en" ? "en-GB" : "bn-BD")}` : ""}</p></div><button disabled={p.role_access} className={p.has_grant || p.role_access ? "btn-outline btn-sm" : "btn-primary btn-sm"} onClick={() => void grantPermission(p.user_id,!p.has_grant)}>{p.role_access ? t("পদ অনুযায়ী অনুমতি") : p.has_grant ? t("অনুমতি বাতিল") : t("অনুমতি দিন")}</button></div>)}</div></section>}

    <section className="card overflow-hidden"><div className="border-b border-line p-4"><h2 className="font-bold text-ink">{t("সংরক্ষিত দাতা তালিকা")} ({rosters.length})</h2></div><div className="overflow-x-auto"><table aria-label={t("সংরক্ষিত দাতা তালিকা")} className="w-full min-w-[680px] text-left text-sm"><thead className="bg-surface-2 text-ink-2"><tr><th scope="col" className="p-3">{t("নাম")}</th><th scope="col" className="p-3">{t("রক্তের গ্রুপ")}</th><th scope="col" className="p-3">{t("এলাকা")}</th><th scope="col" className="p-3">{t("ফোন")}</th><th scope="col" className="p-3">{t("তারিখ")}</th></tr></thead><tbody className="divide-y divide-line">{rosters.map((d) => <tr key={d.id}><td className="p-3">{d.full_name}</td><td className="p-3">{d.blood_group}</td><td className="p-3">{d.upazila}, {d.district}</td><td className="p-3" dir="ltr">{d.phone}</td><td className="p-3">{new Date(d.created_at).toLocaleDateString(lang === "en" ? "en-GB" : "bn-BD")}</td></tr>)}</tbody></table>{rosters.length === 0 && <p className="p-5 text-sm text-ink-3">{t("এখনো কোনো দাতা যোগ করা হয়নি।")}</p>}</div></section>
  </div>;
}
