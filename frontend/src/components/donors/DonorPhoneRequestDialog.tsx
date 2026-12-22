"use client";

import { useSubmissionLock } from "@/lib/useSubmissionLock";

import { useMemo, useRef, useState } from "react";
import { Check, Copy, Phone, X } from "lucide-react";
import type { PublicDonor } from "@/lib/types";
import { createClient } from "@/lib/supabase/client";
import { isValidBdPhone, normalizeBdPhone } from "@/lib/phone";
import { useTr } from "@/lib/useLang";
import { useFocusTrap } from "@/components/ui/useFocusTrap";

type Props = { donor: PublicDonor; onClose: () => void };

export default function DonorPhoneRequestDialog({ donor, onClose }: Props) {
  const { en } = useTr();
  const supabase = useMemo(() => createClient(), []);
  const panelRef = useRef<HTMLElement | null>(null);
  useFocusTrap({ active: true, containerRef: panelRef, onEscape: onClose });
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [trap, setTrap] = useState("");
  const submission = useSubmissionLock();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [accessUrl, setAccessUrl] = useState("");
  const [copied, setCopied] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (trap) return;
    if (!isValidBdPhone(phone) || !normalizeBdPhone(phone)) {
      setError(en ? "Enter a valid Bangladesh mobile number." : "সঠিক বাংলাদেশি মোবাইল নম্বর দিন।");
      return;
    }
    if (!submission.acquire()) return;
    setSubmitting(true);
    try {
      const { data, error: requestError } = await supabase.rpc("submit_donor_phone_request", {
        p_donor_id: donor.id,
        p_requester_name: name.trim(),
        p_requester_phone: normalizeBdPhone(phone),
        p_request_message: message.trim(),
      });
      const row = Array.isArray(data) ? data[0] as { request_id: string; access_token: string } | undefined : undefined;
      if (requestError || !row?.access_token) {
        setError(en ? "Could not send the request. Check your details and try again later." : "অনুরোধ পাঠানো যায়নি। তথ্য যাচাই করে কিছুক্ষণ পর আবার চেষ্টা করুন।");
        return;
      }
      setAccessUrl(`${window.location.origin}/donor-contact#token=${encodeURIComponent(row.access_token)}`);
    } catch {
      setError(en ? "Could not send the request. Check your connection and try again." : "অনুরোধ পাঠানো যায়নি। সংযোগ যাচাই করে আবার চেষ্টা করুন।");
    } finally {
      submission.release();
      setSubmitting(false);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(accessUrl);
      setCopied(true);
    } catch {
      setError(en ? "Copy was blocked. Please save the link shown below." : "কপি করা যায়নি। নিচের লিংকটি সংরক্ষণ করুন।");
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/55 p-0 sm:items-center sm:p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section ref={panelRef} role="dialog" aria-modal="true" aria-labelledby="donor-phone-request-title" className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-line bg-surface p-5 shadow-2xl sm:rounded-3xl sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="eyebrow">{en ? "Private phone request" : "ফোন নম্বরের ব্যক্তিগত অনুরোধ"}</p>
            <h2 id="donor-phone-request-title" className="mt-2 text-xl font-bold text-ink">{en ? `Contact ${donor.full_name}` : `${donor.full_name}-এর সাথে যোগাযোগ`}</h2>
            <p className="mt-1 text-sm text-ink-2">{donor.blood_group} · {donor.district}, {donor.upazila}</p>
          </div>
          <button type="button" onClick={onClose} className="btn-ghost btn-sm" aria-label={en ? "Close" : "বন্ধ করুন"}><X className="h-5 w-5" /></button>
        </div>

        {accessUrl ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-success-200 bg-success-50 p-4 text-sm text-success-900 dark:bg-success-950 dark:text-success-200">
              <p className="flex items-center gap-2 font-bold"><Check className="h-5 w-5" />{en ? "Request sent" : "অনুরোধ পাঠানো হয়েছে"}</p>
              <p className="mt-2 leading-6">{en ? "A designated society officer may contact you. Follow-up and approval are not guaranteed. Save this private link; if the request is approved and access is still valid, it can show the donor's phone number. No account is needed." : "সংগঠনের মনোনীত দায়িত্বশীল যোগাযোগ করতে পারেন; যোগাযোগ বা অনুমোদন নিশ্চিত নয়। এই ব্যক্তিগত লিংকটি সংরক্ষণ করুন; আবেদন অনুমোদিত হলে এবং প্রবেশাধিকার কার্যকর থাকলে দাতার নম্বর দেখা যেতে পারে। লগইন লাগবে না।"}</p>
            </div>
            <label className="label" htmlFor="donor-request-access-link">{en ? "Private status link — keep it secret" : "ব্যক্তিগত স্ট্যাটাস লিংক — গোপন রাখুন"}</label>
            <div className="flex gap-2"><input id="donor-request-access-link" readOnly className="input min-w-0 flex-1 text-xs" value={accessUrl} onFocus={(e) => e.currentTarget.select()} /><button type="button" onClick={() => void copyLink()} className="btn-outline btn-sm shrink-0"><Copy className="h-4 w-4" />{copied ? (en ? "Copied" : "কপি হয়েছে") : (en ? "Copy" : "কপি")}</button></div>
            <p className="text-xs leading-5 text-ink-3">{en ? "This link is the key to your request. Do not forward or post it." : "এই লিংকই আপনার অনুরোধের চাবি। অন্য কাউকে পাঠাবেন না বা প্রকাশ করবেন না।"}</p>
            <button type="button" onClick={onClose} className="btn-primary w-full">{en ? "Done" : "ঠিক আছে"}</button>
          </div>
        ) : (
          <form onSubmit={(event) => void submit(event)} className="mt-5 space-y-4">
            <div><label className="label" htmlFor="requester-name">{en ? "Your name" : "আপনার নাম"}</label><input id="requester-name" className="input mt-1" required minLength={2} maxLength={120} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></div>
            <div><label className="label" htmlFor="requester-phone">{en ? "Your mobile number" : "আপনার মোবাইল নম্বর"}</label><input id="requester-phone" className="input mt-1" required type="tel" inputMode="tel" autoComplete="tel" maxLength={24} placeholder="01XXXXXXXXX" value={phone} onChange={(e) => setPhone(e.target.value)} /><p className="mt-1 text-xs text-ink-3">{en ? "A designated officer will use this number to call you." : "মনোনীত দায়িত্বশীল এই নম্বরে আপনাকে ফোন করবেন।"}</p></div>
            <div><label className="label" htmlFor="request-message">{en ? "Why do you need to contact this donor?" : "কেন এই দাতার সাথে যোগাযোগ করতে চান?"}</label><textarea id="request-message" className="input mt-1" rows={3} required minLength={8} maxLength={600} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={en ? "Briefly explain the blood need and hospital/location. Do not add extra sensitive details." : "রক্তের প্রয়োজন ও হাসপাতাল/এলাকা সংক্ষেপে লিখুন। অপ্রয়োজনীয় সংবেদনশীল তথ্য দেবেন না।"} /></div>
            <div aria-hidden="true" className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden"><label htmlFor="request-company">Company</label><input id="request-company" tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} /></div>
            {error && <p role="alert" className="rounded-xl bg-blood-50 p-3 text-sm text-blood-800 dark:bg-blood-950 dark:text-blood-200">{error}</p>}
            <p className="text-xs leading-5 text-ink-3">{en ? "Your contact details go only to assigned reviewers, who call you before deciding. The donor's number stays hidden until approval." : "আপনার তথ্য শুধু মনোনীত পর্যালোচকেরা দেখবেন; সিদ্ধান্তের আগে তারা ফোন করবেন। অনুমোদন না হওয়া পর্যন্ত দাতার নম্বর গোপন থাকবে।"}</p>
            <button className="btn-primary w-full" disabled={submitting}><Phone className="h-4 w-4" />{submitting ? (en ? "Sending…" : "পাঠানো হচ্ছে…") : (en ? "Send request" : "অনুরোধ পাঠান")}</button>
          </form>
        )}
      </section>
    </div>
  );
}
