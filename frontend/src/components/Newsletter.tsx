"use client";

import { useState } from "react";
import { Mail } from "lucide-react";
import { useToast } from "@/components/Toast";
import { useTr } from "@/lib/useLang";
import { newsletterSchema } from "@/lib/validation";

export default function Newsletter() {
  const { t: tx } = useTr();
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = newsletterSchema.safeParse({ email });
    if (!parsed.success) {
      toast("error", tx("সঠিক ইমেইল ঠিকানা দিন।"));
      return;
    }
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      setEmail("");
      toast("success", tx("ধন্যবাদ! আপনি নিউজলেটারে যুক্ত হয়েছেন।"));
    }, 600);
  };

  return (
    <section className="container-page pb-14">
      <div className="rounded-2xl border border-line bg-surface p-5 shadow-xs sm:p-6">
        <div className="grid items-center gap-5 md:grid-cols-2">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-tint text-brand-600">
              <Mail className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-ui-lg font-bold text-ink">
                {tx("আপডেট পেতে চান?")}
              </h2>
              <p className="mt-0.5 text-ui-sm text-ink-2">
                {tx("রক্তদান শিবির, জরুরি অনুরোধ ও সমিতির খবর সরাসরি আপনার ইনবক্সে পান।")}
              </p>
            </div>
          </div>
          <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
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
            />
            <button disabled={busy} className="btn-primary shrink-0">
              {busy ? "…" : tx("সাবস্ক্রাইব")}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
