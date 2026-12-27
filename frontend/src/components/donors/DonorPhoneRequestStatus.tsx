"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, Clock3, Phone, RefreshCw, XCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useTr } from "@/lib/useLang";
import { Card } from "@/components/ui/Card";

type StatusRow = { request_status: string; donor_phone: string | null; donor_name: string | null; blood_group: string | null; expires_at: string | null };

export default function DonorPhoneRequestStatus() {
  const { en } = useTr();
  const supabase = useMemo(() => createClient(), []);
  const [token, setToken] = useState("");
  const [result, setResult] = useState<StatusRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const accessToken = hash.get("token") ?? "";
    setToken(accessToken);
    if (accessToken) {
      // The bearer token should not remain in the address bar, browser history,
      // copied URLs, or analytics page location after it has been captured.
      window.history.replaceState(
        window.history.state,
        "",
        `${window.location.pathname}${window.location.search}`,
      );
    }
  }, []);

  const check = useCallback(async () => {
    if (!token) { setLoading(false); return; }
    setLoading(true);
    setFailed(false);
    const { data, error } = await supabase.rpc("get_donor_phone_request_status", { p_access_token: token });
    const row = Array.isArray(data) ? data[0] as StatusRow | undefined : undefined;
    if (error || !row) {
      setFailed(true);
      setResult(null);
    } else {
      setResult(row);
    }
    setLoading(false);
  }, [supabase, token]);

  useEffect(() => { if (token) void check(); else if (token === "") setLoading(false); }, [check, token]);

  const statusTitle: Record<string, string> = en
    ? { pending: "Waiting for the society officer", approved: "Request approved", rejected: "Request not approved", expired: "Request link expired" }
    : { pending: "সংগঠনের দায়িত্বশীলের সিদ্ধান্তের অপেক্ষায়", approved: "অনুরোধ অনুমোদিত হয়েছে", rejected: "অনুরোধ অনুমোদিত হয়নি", expired: "অনুরোধের লিংকের মেয়াদ শেষ" };

  return (
    <main className="container-page py-12 sm:py-16">
      <Card as="section" className="mx-auto max-w-2xl p-6 sm:p-9">
        <p className="eyebrow">{en ? "Donor contact request" : "দাতার নম্বরের অনুরোধ"}</p>
        <h1 className="mt-2 text-2xl font-extrabold text-ink">{en ? "Check your request" : "আপনার অনুরোধের অবস্থা"}</h1>
        {!token ? <p className="mt-4 rounded-xl bg-surface-2 p-4 text-sm leading-6 text-ink-2">{en ? "Open the private link you saved after submitting the request. No login is required." : "অনুরোধ পাঠানোর পর সংরক্ষণ করা ব্যক্তিগত লিংকটি খুলুন। লগইন লাগবে না।"}</p> : loading ? <p role="status" className="mt-6 text-sm text-ink-2">{en ? "Checking…" : "অবস্থা দেখা হচ্ছে…"}</p> : failed ? <div role="alert" className="mt-6 rounded-xl bg-blood-50 p-4 text-sm text-blood-900 dark:bg-blood-950 dark:text-blood-200">{en ? "Could not check the request. The private link may be invalid; try again." : "অনুরোধ দেখা যায়নি। ব্যক্তিগত লিংকটি ভুল হতে পারে; আবার চেষ্টা করুন।"}</div> : result ? (
          <div className="mt-6 rounded-2xl border border-line bg-surface-2 p-5">
            <div className="flex items-start gap-3">
              {result.request_status === "approved" ? <CheckCircle2 className="mt-0.5 h-6 w-6 text-success" /> : result.request_status === "rejected" || result.request_status === "expired" ? <XCircle className="mt-0.5 h-6 w-6 text-ink-3" /> : <Clock3 className="mt-0.5 h-6 w-6 text-brand" />}
              <div className="min-w-0 flex-1">
                <h2 className="font-bold text-ink">{statusTitle[result.request_status] ?? (en ? "Request status" : "অনুরোধের অবস্থা")}</h2>
                {result.request_status === "pending" && <p className="mt-2 text-sm leading-6 text-ink-2">{en ? "A designated officer will call the number you supplied and review the request offline. The donor's number remains hidden until approval." : "মনোনীত দায়িত্বশীল আপনার দেওয়া নম্বরে ফোন করে অফলাইনে অনুরোধ যাচাই করবেন। অনুমোদনের আগে দাতার নম্বর গোপন থাকবে।"}</p>}
                {result.request_status === "approved" && result.donor_phone && <div className="mt-4"><p className="text-sm text-ink-2">{result.donor_name} · {result.blood_group}</p><a dir="ltr" className="btn-primary mt-3" href={`tel:${result.donor_phone}`}><Phone className="h-4 w-4" />{result.donor_phone}</a><p className="mt-3 text-xs text-ink-3">{en ? "Use this number only for the request described. Access expires in 7 days." : "এই নম্বরটি শুধু বর্ণিত অনুরোধের জন্য ব্যবহার করুন। ৭ দিন পর প্রবেশাধিকার শেষ হবে।"}</p></div>}
                {result.request_status === "rejected" && <p className="mt-2 text-sm text-ink-2">{en ? "The officer will contact you if follow-up is needed." : "প্রয়োজনে দায়িত্বশীল আপনার সাথে যোগাযোগ করবেন।"}</p>}
                {result.request_status === "expired" && <p className="mt-2 text-sm text-ink-2">{en ? "Please submit a new request if you still need help." : "এখনো প্রয়োজন থাকলে নতুন করে অনুরোধ পাঠান।"}</p>}
                {result.request_status === "approved" && !result.donor_phone && <p className="mt-2 text-sm text-ink-2">{en ? "The approved donor record is no longer available." : "অনুমোদিত দাতা-রেকর্ডটি আর পাওয়া যাচ্ছে না।"}</p>}
              </div>
            </div>
            {result.request_status === "pending" && <button type="button" onClick={() => void check()} className="btn-outline mt-5"><RefreshCw className="h-4 w-4" />{en ? "Refresh status" : "অবস্থা আবার দেখুন"}</button>}
          </div>
        ) : null}
        <p className="mt-5 text-xs leading-5 text-ink-3">{en ? "Keep this private link secret. Anyone who has it may check the status; approved requests reveal the donor number until expiry." : "ব্যক্তিগত লিংকটি গোপন রাখুন। লিংক যার কাছে থাকবে সে অবস্থা দেখতে পারবে; অনুমোদনের পর মেয়াদ থাকা পর্যন্ত দাতার নম্বরও দেখতে পারবে।"}</p>
      </Card>
    </main>
  );
}
