"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Clock3, LockKeyhole, Phone, RefreshCw, ShieldCheck, X } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/lazy";
import { useToast } from "@/components/Toast";
import { Card, CardBody } from "@/components/ui/Card";
import { useTr } from "@/lib/useLang";

type RequestRow = { id: string; donor_id: string; donor_name: string; blood_group: string; requester_name: string; requester_phone: string; request_message: string; status: string; created_at: string; request_expires_at: string; access_expires_at: string | null };
type Reviewer = { user_id: string; full_name: string | null; role: string; is_active: boolean; has_grant: boolean; expires_at: string | null };

export default function DonorRequestsPage() {
  const { t, en, lang } = useTr();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [allowed, setAllowed] = useState(false);
  const [canAssign, setCanAssign] = useState(false);
  const [requests, setRequests] = useState<RequestRow[]>([]);
  const [reviewers, setReviewers] = useState<Reviewer[]>([]);
  const [busyId, setBusyId] = useState("");

  const load = useCallback(async () => {
    const supabase = await getBrowserClient();
    setLoading(true);
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) { setAllowed(false); setLoading(false); return; }
    const [permission, memberPermission] = await Promise.all([
      supabase.rpc("has_permission", { p_permission_key: "donor.contact.requests.manage", p_org_id: null }),
      supabase.rpc("has_permission", { p_permission_key: "members.manage", p_org_id: null }),
    ]);
    const mayReview = !permission.error && permission.data === true;
    const mayAssign = !memberPermission.error && memberPermission.data === true;
    setAllowed(mayReview);
    setCanAssign(mayAssign);
    if (!mayReview) { setLoading(false); return; }
    const [r, people] = await Promise.all([
      supabase.rpc("list_donor_phone_requests"),
      mayAssign ? supabase.rpc("list_donor_request_reviewers") : Promise.resolve({ data: [], error: null }),
    ]);
    setRequests((r.data ?? []) as RequestRow[]);
    setReviewers((people.data ?? []) as Reviewer[]);
    if (r.error) toast("error", t("অনুরোধ তালিকা আনা যায়নি।"));
    setLoading(false);
  }, [toast, t]);

  useEffect(() => { void load(); }, [load]);

  const review = async (row: RequestRow, approve: boolean) => {
    const supabase = await getBrowserClient();
    if (busyId) return;
    if (approve && !window.confirm(en ? "Have you called the requester offline and verified the need? Approving will reveal the donor's phone to their private link for 7 days." : "আপনি কি আবেদনকারীকে অফলাইনে ফোন করে প্রয়োজন যাচাই করেছেন? অনুমোদন দিলে তার ব্যক্তিগত লিংকে ৭ দিনের জন্য দাতার নম্বর দেখা যাবে?")) return;
    setBusyId(row.id);
    const { error } = await supabase.rpc("review_donor_phone_request", { p_request_id: row.id, p_approve: approve });
    setBusyId("");
    if (error) toast("error", t("অনুরোধ হালনাগাদ করা যায়নি।"));
    else { toast("success", approve ? t("অনুরোধ অনুমোদিত হয়েছে।") : t("অনুরোধ প্রত্যাখ্যান হয়েছে।")); await load(); }
  };

  const toggleReviewer = async (reviewer: Reviewer) => {
    const supabase = await getBrowserClient();
    if (busyId) return;
    setBusyId(reviewer.user_id);
    const { error } = await supabase.rpc("set_donor_request_reviewer", { p_user_id: reviewer.user_id, p_grant: !reviewer.has_grant, p_days: 90 });
    setBusyId("");
    if (error) toast("error", t("অনুমতি পরিবর্তন করা যায়নি।")); else { toast("success", t("অনুমতি হালনাগাদ হয়েছে।")); await load(); }
  };

  const pendingCount = requests.filter((r) => r.status === "pending").length;
  if (loading) return <Card className="animate-pulse p-10 text-center"><CardBody>{t("লোড হচ্ছে…")}</CardBody></Card>;
  if (!allowed) return <Card className="p-8 text-center"><CardBody><LockKeyhole className="mx-auto h-8 w-8 text-ink-3"/><h1 className="mt-3 text-xl font-bold">{t("দাতার নম্বরের অনুরোধ দেখার অনুমতি নেই")}</h1><p className="mt-2 text-sm text-ink-2">{t("শুধু মনোনীত সংগঠনের দায়িত্বশীলরা অনুরোধ দেখতে পারবেন।")}</p></CardBody></Card>;

  return <div className="space-y-6">
    <header className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="font-display text-2xl font-extrabold text-ink">{t("দাতার ফোন নম্বরের অনুরোধ")}</h1><p className="mt-1 text-sm text-ink-2">{t("আবেদনকারীর সাথে অফলাইনে ফোনে কথা বলে যাচাই করার পরই অনুমোদন দিন।")}</p></div><button className="btn-outline btn-sm" onClick={() => void load()}><RefreshCw className="h-4 w-4"/>{t("রিফ্রেশ")}</button></header>

    <Card><CardBody className="p-5"><h2 className="flex items-center gap-2 text-lg font-bold text-ink"><Clock3 className="h-5 w-5 text-brand"/>{t("অপেক্ষমাণ অনুরোধ")} <span className="badge">{pendingCount}</span></h2>
      <div className="mt-3 divide-y divide-line">{requests.length ? requests.map((r) => <Card key={r.id} className="py-4"><CardBody><div className="flex flex-wrap items-start justify-between gap-4"><div className="min-w-0 flex-1"><p className="font-semibold text-ink">{r.donor_name} · {r.blood_group}</p><p className="mt-1 text-sm text-ink-2">{t("আবেদনকারী")}: {r.requester_name}</p><a dir="ltr" href={`tel:${r.requester_phone}`} className="mt-1 inline-flex items-center gap-2 text-sm font-semibold text-brand underline"><Phone className="h-4 w-4"/>{r.requester_phone}</a><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-ink-2">{r.request_message}</p><p className="mt-2 text-xs text-ink-3">{new Date(r.created_at).toLocaleString(lang === "en" ? "en-GB" : "bn-BD")} · {r.status === "pending" ? t("অপেক্ষমাণ") : r.status === "approved" ? t("অনুমোদিত") : r.status === "rejected" ? t("প্রত্যাখ্যাত") : t("মেয়াদ শেষ")}</p>{r.status === "approved" && r.access_expires_at && <p className="mt-1 text-xs text-ink-3">{t("অনুমোদিত লিংকের মেয়াদ")}: {new Date(r.access_expires_at).toLocaleString(lang === "en" ? "en-GB" : "bn-BD")}</p>}</div>{r.status === "pending" && <div className="flex gap-2"><button disabled={busyId === r.id} className="btn-primary btn-sm" onClick={() => void review(r,true)}><Check className="h-4 w-4"/>{t("অফলাইনে যাচাই করে অনুমোদন")}</button><button disabled={busyId === r.id} className="btn-outline btn-sm" onClick={() => void review(r,false)}><X className="h-4 w-4"/>{t("প্রত্যাখ্যান")}</button></div>}</div></CardBody></Card>) : <p className="py-4 text-sm text-ink-3">{t("এখনো কোনো অনুরোধ আসেনি।")}</p>}</div>
    </CardBody>
    </Card>

    {canAssign && <Card><CardBody className="p-5"><h2 className="flex items-center gap-2 text-lg font-bold text-ink"><ShieldCheck className="h-5 w-5 text-brand"/>{t("মনোনীত পর্যালোচক")}</h2><p className="mt-1 text-sm text-ink-2">{t("সভাপতি বা প্রতিষ্ঠাতা সক্রিয় সদস্যকে ৯০ দিনের জন্য মনোনীত বা প্রত্যাহার করতে পারেন।")}</p><div className="mt-3 max-h-96 divide-y divide-line overflow-auto">{reviewers.map((person) => <div key={person.user_id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="font-semibold text-ink">{person.full_name ?? t("নাম নেই")}</p><p className="text-xs text-ink-3">{person.role}{person.has_grant && person.expires_at ? ` · ${t("মেয়াদ")}: ${new Date(person.expires_at).toLocaleDateString(lang === "en" ? "en-GB" : "bn-BD")}` : ""}</p></div><button disabled={busyId === person.user_id} className={person.has_grant ? "btn-outline btn-sm" : "btn-primary btn-sm"} onClick={() => void toggleReviewer(person)}>{person.has_grant ? t("অনুমতি বাতিল") : t("মনোনীত করুন")}</button></div>)}</div></CardBody></Card>}
  </div>;
}
