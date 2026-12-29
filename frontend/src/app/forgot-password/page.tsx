"use client";

import { useState } from "react";
import Link from "next/link";
import { getBrowserClient } from "@/lib/supabase/lazy";
import { AuthShell, AuthError, AuthSuccess } from "@/components/auth/AuthShell";
import { FormField } from "@/components/ui/FormField";
import { useTr } from "@/lib/useLang";
import { authErrorMessage } from "@/lib/authError";

export default function ForgotPasswordPage() {
  const { t: tx, lang } = useTr();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    const supabase = await getBrowserClient();
    e.preventDefault();
    setError(null);
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      // আগে next=/login ছিল — লিংক কাজ করলেও নতুন পাসওয়ার্ড লেখার জায়গা নেই
      redirectTo: `${location.origin}/auth/callback?next=/reset-password`,
    });
    setLoading(false);
    if (error) {
      setError(authErrorMessage(error, lang));
      return;
    }
    setDone(true);
  };

  return (
    <AuthShell title={tx("পাসওয়ার্ড রিসেট")} subtitle={tx("রিসেট লিংকের জন্য ইমেইল দিন")}>
      {done ? (
        <div className="text-center">
          <AuthSuccess text={tx("রিসেট লিংক আপনার ইমেইলে পাঠানো হয়েছে। ইনবক্স চেক করুন।")} />
          <Link href="/login" className="btn-outline mt-5">
            {tx("লগইন পেজে ফিরুন")}
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          {error && <AuthError text={error} />}
          <FormField label={tx("ইমেইল")} htmlFor="reset-email" required>
            <input
              id="reset-email"
              type="email"
              required
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </FormField>
          <button disabled={loading} className="btn-primary w-full">
            {loading ? tx("পাঠানো হচ্ছে…") : tx("রিসেট লিংক পাঠান")}
          </button>
        </form>
      )}
      <p className="mt-5 text-center text-sm text-ink-2">
        <Link href="/login" className="font-semibold text-brand hover:underline">
          {tx("← লগইনে ফিরুন")}
        </Link>
      </p>
    </AuthShell>
  );
}
