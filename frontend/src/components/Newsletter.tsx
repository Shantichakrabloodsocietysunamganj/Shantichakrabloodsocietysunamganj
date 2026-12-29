"use client";

import { useState } from "react";
import { Mail } from "lucide-react";
import { useToast } from "@/components/Toast";
import { useTr } from "@/lib/useLang";
import { dbErrorMessage } from "@/lib/dbError";

/**
 * Newsletter form.
 *
 * এই ফর্মটা আগে কিছুই সংরক্ষণ করত না — `setTimeout(…, 600)` চালিয়ে
 * তারপর "ধন্যবাদ, আপনি যুক্ত হয়েছেন" দেখাত। কোনো টেবিল, কোনো কল, কিছুই
 * ছিল না; ফলে প্রতিটি সাবস্ক্রিপশন নীরবে হারিয়ে যেত। ব্যবহারকারী ভাবতেন
 * কাজ হয়েছে, আর সেটাই সবচেয়ে খারাপ ধরনের "কাজ করছে না"।
 *
 * এখন `subscribe_to_newsletter(email)` RPC ডাকা হয়, যা লোয়ারকেস করে
 * অন-কনফ্লিক্ট-ইগনোর দিয়ে সংরক্ষণ করে। ব্যর্থ হলে সফলতার বার্তা দেখানো
 * হয় না, বরং ব্যবহারকারীর ভাষায় কারণ + আবার চেষ্টা করার পথ থাকে।
 */
export default function Newsletter() {
  const { t: tx, lang } = useTr();
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError(null);
    // যাচাইয়ের স্কিমা ও zod শুধু সাবমিটের সময় লোড হয় — প্রথম বান্ডলে থাকে না।
    const { newsletterSchema } = await import("@/lib/validation");
    const parsed = newsletterSchema.safeParse({ email });
    if (!parsed.success) {
      setError(tx("সঠিক ইমেইল ঠিকানা দিন।"));
      return;
    }
    setBusy(true);
    try {
      // Supabase ক্লায়েন্ট শুধু সাবমিটের সময়ে লোড হয় — প্রাথমিক বান্ডলে থাকে না।
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const { error: rpcError } = await supabase.rpc("subscribe_to_newsletter", {
        p_email: parsed.data.email,
      });
      if (rpcError) throw rpcError;
      setEmail("");
      toast("success", tx("ধন্যবাদ! আপনি নিউজলেটারে যুক্ত হয়েছেন।"));
    } catch (err) {
      // সফলতার ভান নয় — আসল কারণটা বলা হয়
      setError(dbErrorMessage(err as { code?: string; message?: string }, lang));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="container-page pb-14">
      <div className="rounded-2xl border border-line bg-surface p-5 shadow-xs sm:p-6">
        <div className="grid items-center gap-5 md:grid-cols-2">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-tint text-brand">
              <Mail className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-ui-lg font-bold text-ink">
                {tx("আপডেট পেতে চান?")}
              </h2>
              <p className="mt-0.5 text-ui-sm text-ink-2">
                {lang === "en" ? "Register your email for possible society updates. Delivery frequency is not guaranteed." : "সমিতির সম্ভাব্য আপডেটের জন্য ইমেইল নিবন্ধন করুন। বার্তা পাওয়ার নির্দিষ্ট সময় নিশ্চিত নয়।"}
              </p>
              <p className="mt-1 text-xs text-ink-3">{lang === "en" ? "To remove your email, contact the society." : "ইমেইল মুছতে সমিতির সঙ্গে যোগাযোগ করুন।"} <a href="/contact" className="font-semibold text-brand underline">{lang === "en" ? "Contact" : "যোগাযোগ"}</a></p>
            </div>
          </div>
          <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row" noValidate>
            <label htmlFor="newsletter-email" className="sr-only">
              {tx("আপনার ইমেইল")}
            </label>
            <input
              id="newsletter-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={tx("আপনার ইমেইল")}
              className="input"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "newsletter-error" : undefined}
            />
            <button
              type="submit"
              disabled={busy}
              className="btn-primary min-h-11 shrink-0 disabled:opacity-60"
            >
              {busy ? tx("পাঠানো হচ্ছে…") : tx("সাবস্ক্রাইব")}
            </button>
          </form>
          {error && (
            <p
              id="newsletter-error"
              role="alert"
              className="text-ui-sm font-medium text-blood md:col-start-2"
            >
              {error}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
