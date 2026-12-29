"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getBrowserClient } from "@/lib/supabase/lazy";
import { AuthShell, AuthError, AuthSuccess } from "@/components/auth/AuthShell";
import { FormField } from "@/components/ui/FormField";
import { useTr } from "@/lib/useLang";
import { authErrorMessage } from "@/lib/authError";
import { MIN_PASSWORD_LENGTH, passwordProblem } from "@/lib/password-policy";

/**
 * /reset-password — নতুন পাসওয়ার্ড বসানোর পাতা।
 *
 * রিসেট লিংকে ক্লিক করলে `/auth/callback` সেশন তৈরি করে এখানে পাঠায়।
 * আগে এই পাতা ছিলই না: `resetPasswordForEmail`-এ `redirectTo` ছিল
 * `/auth/callback?next=/login`, অর্থাৎ রিসেট শেষ হতো লগইন পাতায় — যেখানে
 * নতুন পাসওয়ার্ড লেখার কোনো ঘর নেই। অর্থাৎ লিংক কাজ করলেও পাসওয়ার্ড
 * বদলানো যেত না।
 */
export default function ResetPasswordPage() {
  const { t: tx, lang } = useTr();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [hasSession, setHasSession] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let cancelled = false;
    // ক্লায়েন্ট শুধু দরকারের মুহূর্তে লেজি লোড হয়।
    void (async () => {
      const supabase = await getBrowserClient();
      const { data } = await supabase.auth.getUser();
      if (cancelled) return;
      setHasSession(Boolean(data.user));
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = await getBrowserClient();
    if (busy) return;
    setError(null);
    const pwProblem = passwordProblem(password);
    if (pwProblem) {
      setError(tx(pwProblem));
      return;
    }
    if (password !== confirm) {
      setError(tx("দুটো পাসওয়ার্ড মিলছে না। আবার লিখুন।"));
      return;
    }
    setBusy(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (updateError) {
      setError(authErrorMessage(updateError, lang));
      return;
    }
    setDone(true);
    // সেশন ইতিমধ্যেই আছে — সরাসরি ড্যাশবোর্ডে, আবার লগইন করতে হবে না
    window.setTimeout(() => {
      router.push("/dashboard");
      router.refresh();
    }, 1200);
  };

  if (!ready) {
    return (
      <AuthShell title={tx("নতুন পাসওয়ার্ড")} subtitle={tx("একটু অপেক্ষা করুন…")}>
        <p role="status" className="py-6 text-center text-sm text-ink-2">
          {tx("লোড হচ্ছে…")}
        </p>
      </AuthShell>
    );
  }

  // সেশন ছাড়া এই পাতায় আসার মানে লিংক ব্যবহৃত/মেয়াদোত্তীর্ণ
  if (!hasSession) {
    return (
      <AuthShell title={tx("লিংকটি কাজ করছে না")} subtitle={tx("নতুন লিংক চেয়ে নিন")}>
        <div className="space-y-4">
          <AuthError
            text={tx(
              "রিসেট লিংকটির মেয়াদ শেষ, অথবা আগেই ব্যবহার হয়ে গেছে। নিচ থেকে আবার লিংক চাইতে পারেন।",
            )}
          />
          <Link href="/forgot-password" className="btn-primary w-full">
            {tx("আবার রিসেট লিংক চাই")}
          </Link>
          <Link href="/login" className="btn-outline w-full">
            {tx("লগইন পেজে ফিরুন")}
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell title={tx("নতুন পাসওয়ার্ড দিন")} subtitle={tx("মনে রাখা সহজ, অনুমান করা কঠিন")}>
      {done ? (
        <div className="text-center">
          <AuthSuccess text={tx("পাসওয়ার্ড বদলানো হয়েছে। ড্যাশবোর্ডে নিয়ে যাচ্ছি…")} />
          <Link href="/dashboard" className="btn-outline mt-5">
            {tx("ড্যাশবোর্ডে যান")}
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          {error && <AuthError text={error} />}
          <FormField label={tx("নতুন পাসওয়ার্ড")} htmlFor="new-password" required hint={tx("কমপক্ষে ৮ অক্ষর")}>
            <input
              id="new-password"
              type="password"
              required
              minLength={MIN_PASSWORD_LENGTH}
              autoComplete="new-password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </FormField>
          <FormField label={tx("আবার লিখুন")} htmlFor="confirm-password" required>
            <input
              id="confirm-password"
              type="password"
              required
              autoComplete="new-password"
              className="input"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </FormField>
          <button disabled={busy} className="btn-primary w-full">
            {busy ? tx("সংরক্ষণ হচ্ছে…") : tx("পাসওয়ার্ড সংরক্ষণ করুন")}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
