"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useTr } from "@/lib/useLang";
import { CalendarDays, CheckCircle2, Clock3, MapPin, Phone, Send } from "lucide-react";

type Campaign = { id: string; title: string; description: string | null; location: string | null; starts_at: string; ends_at: string; status: string; is_live: boolean };
type Donor = { id: string; campaign_id: string | null; campaign_title: string | null; organization_name: string; full_name: string; blood_group: string; district: string; upazila: string; created_at: string };
type RequestState = { status: string; phone?: string; busy?: boolean };

export default function CampaignsClient({ campaigns, donors }: { campaigns: Campaign[]; donors: Donor[] }) {
  const { t, lang } = useTr();
  const supabase = useMemo(() => createClient(), []);
  const [userId, setUserId] = useState<string | null>(null);
  const [states, setStates] = useState<Record<string, RequestState>>({});
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    let active = true;
    void (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!active) return;
      setUserId(user?.id ?? null);
      if (!user) return;
      const { data } = await supabase.rpc("get_my_campaign_contact_requests");
      if (!active) return;
      const next: Record<string, RequestState> = {};
      for (const row of (data ?? []) as { roster_id: string; status: string }[]) next[row.roster_id] = { status: row.status };
      setStates(next);
    })();
    return () => { active = false; };
  }, [supabase]);

  const requestPhone = async (id: string) => {
    if (!userId) return;
    setNotice("");
    const current = states[id];
    setStates((all) => ({ ...all, [id]: { ...all[id], busy: true } }));
    if (current?.status === "approved") {
      const { data, error } = await supabase.rpc("get_campaign_donor_phone", { p_roster_id: id });
      if (error || typeof data !== "string") {
        setStates((all) => ({ ...all, [id]: { status: "approved" } }));
        setNotice(t("নম্বর দেখানো যায়নি। আবার চেষ্টা করুন।"));
      } else setStates((all) => ({ ...all, [id]: { status: "approved", phone: data } }));
      return;
    }
    const { error } = await supabase.rpc("submit_campaign_contact_request", { p_roster_id: id, p_message: message || null });
    if (error) {
      setStates((all) => ({ ...all, [id]: { ...all[id], busy: false } }));
      setNotice(t("অনুরোধ পাঠানো যায়নি। লগইন করে আবার চেষ্টা করুন।"));
    } else {
      setStates((all) => ({ ...all, [id]: { status: "pending" } }));
      setMessage("");
      setNotice(t("নম্বরের অনুরোধ পাঠানো হয়েছে। অনুমোদনের পর এখানেই দেখা যাবে।"));
    }
  };

  const live = campaigns.filter((c) => c.is_live);
  const upcoming = campaigns.filter((c) => !c.is_live && c.status === "scheduled" && new Date(c.ends_at).getTime() > Date.now());
  return <div className="mt-8 space-y-10">
    {live.length > 0 && <section aria-labelledby="campaign-live-title"><div className="mb-4 flex items-center gap-2"><span className="relative flex h-3 w-3"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-60"/><span className="relative inline-flex h-3 w-3 rounded-full bg-success"/></span><h2 id="campaign-live-title" className="text-xl font-extrabold text-success">{t("এখন ক্যাম্পেইন চলছে")}</h2></div><div className="grid gap-4 md:grid-cols-2">{live.map((c) => <CampaignCard key={c.id} campaign={c} lang={lang} live/>)}</div></section>}
    {upcoming.length > 0 && <section><h2 className="mb-4 text-xl font-bold text-ink">{t("আসন্ন ক্যাম্পেইন")}</h2><div className="grid gap-4 md:grid-cols-2">{upcoming.map((c) => <CampaignCard key={c.id} campaign={c} lang={lang}/>)}</div></section>}
    {!live.length && !upcoming.length && <section className="card p-5 text-sm text-ink-2">{t("এই মুহূর্তে কোনো চলমান বা আসন্ন ক্যাম্পেইন নেই।")}</section>}
    <section><div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-xl font-extrabold text-ink">{t("দাতা তালিকা")}</h2><p className="mt-1 text-sm text-ink-2">{t("নাম ও এলাকা দেখা যাবে; ফোন নম্বর পেতে অনুমতি লাগবে।")}</p></div></div>
      {!userId && <p className="mt-4 rounded-xl border border-brand-100 bg-tint p-3 text-sm text-ink-2">{t("ফোন নম্বরের অনুরোধ করতে লগইন করুন।")} <Link className="font-bold text-brand underline" href="/login?next=/campaigns">{t("লগইন")}</Link></p>}
      {notice && <p role="status" className="mt-3 rounded-xl bg-surface-2 p-3 text-sm text-ink-2">{notice}</p>}
      {userId && <label className="mt-4 block max-w-xl text-sm text-ink-2">{t("অনুরোধের বার্তা (ঐচ্ছিক)")}<input className="input mt-1" maxLength={500} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={t("কেন যোগাযোগ করতে চান লিখুন")}/></label>}
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{donors.map((d) => { const state = states[d.id]; return <article key={d.id} className="card p-4"><div className="flex items-start justify-between gap-2"><h3 className="font-bold text-ink">{d.full_name}</h3><span className="rounded-full bg-blood-50 px-2.5 py-1 text-sm font-extrabold text-blood dark:bg-blood-950 dark:text-blood-300">{d.blood_group}</span></div><p className="mt-1 text-xs text-ink-3">{d.organization_name}{d.campaign_title ? ` · ${d.campaign_title}` : ""}</p><p className="mt-2 flex items-center gap-1 text-sm text-ink-2"><MapPin className="h-4 w-4 shrink-0"/>{d.upazila}, {d.district}</p>{state?.phone ? <a dir="ltr" className="btn-primary btn-sm mt-3" href={`tel:${state.phone}`}><Phone className="h-4 w-4"/>{state.phone}</a> : <button className="btn-outline btn-sm mt-3" disabled={!userId || state?.busy || state?.status === "pending"} onClick={() => void requestPhone(d.id)}>{state?.busy ? t("অপেক্ষা করুন…") : state?.status === "pending" ? <><Clock3 className="h-4 w-4"/>{t("অনুমতির অপেক্ষায়")}</> : state?.status === "approved" ? <><Phone className="h-4 w-4"/>{t("অনুমোদিত নম্বর দেখুন")}</> : <><Send className="h-4 w-4"/>{t("নম্বরের অনুরোধ")}</>}</button>}</article>; })}</div>{donors.length === 0 && <p className="card mt-4 p-5 text-sm text-ink-3">{t("এখনো কোনো দাতা তালিকাভুক্ত নেই।")}</p>}
    </section>
  </div>;
}

function CampaignCard({ campaign, lang, live = false }: { campaign: Campaign; lang: string; live?: boolean }) {
  const { t } = useTr();
  const locale = lang === "en" ? "en-GB" : "bn-BD";
  return <article className={`card p-5 ${live ? "border-success-300 ring-1 ring-success-200" : ""}`}><span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${live ? "bg-success-50 text-success-700 dark:bg-success-950 dark:text-success-300" : "bg-tint text-on-tint"}`}>{live ? <><CheckCircle2 className="h-3.5 w-3.5"/>{t("চলমান")}</> : <><CalendarDays className="h-3.5 w-3.5"/>{t("নির্ধারিত")}</>}</span><h3 className="mt-3 text-lg font-bold text-ink">{campaign.title}</h3><p className="mt-2 flex flex-wrap items-center gap-1 text-sm text-ink-2"><Clock3 className="h-4 w-4"/>{new Date(campaign.starts_at).toLocaleString(locale)} — {new Date(campaign.ends_at).toLocaleString(locale)}</p>{campaign.location && <p className="mt-1 flex items-center gap-1 text-sm text-ink-2"><MapPin className="h-4 w-4"/>{campaign.location}</p>}{campaign.description && <p className="mt-3 text-sm leading-6 text-ink-2">{campaign.description}</p>}</article>;
}
