"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { getBrowserClient } from "@/lib/supabase/lazy";
import { AuthShell, AuthError } from "@/components/auth/AuthShell";
import { FormField } from "@/components/ui/FormField";
import { useTr } from "@/lib/useLang";
import { authErrorMessage } from "@/lib/authError";

export default function LoginPage() {
  const { t: tx, lang } = useTr();
  const router = useRouter();
  const searchParams = useSearchParams();
  /* সুরক্ষিত পেজ থেকে পাঠানো হলে লগইনের পরে সেখানেই ফিরবে */
  const next = (() => {
    const raw = searchParams.get("next") ?? "";
    return raw.startsWith("/") && !raw.startsWith("//") ? raw : "/";
  })();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // /auth/callback ব্যর্থ হলে এখানেই ফেরত পাঠায় (অনুপস্থিত/মেয়াদোত্তীর্ণ কোড)
  const linkProblem = searchParams.get("error") === "link_used";

  const submit = async (e: React.FormEvent) => {
    const supabase = await getBrowserClient();
    e.preventDefault();
    setError(null);
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) {
      setError(authErrorMessage(error, lang));
      return;
    }
    router.push(next);
    router.refresh();
  };

  return (
    <AuthShell title={tx("লগইন করুন")} subtitle={tx("আপনার অ্যাকাউন্টে প্রবেশ করুন")}>
      <form onSubmit={submit} className="space-y-4">
        {/* লিংকের মেয়াদ শেষ / আগেই ব্যবহৃত — নিঃশব্দে হোমপেজে পড়ার বদলে ব্যাখ্যা */}
        {linkProblem && !error && (
          <AuthError
            text={tx(
              "লিংকটির মেয়াদ শেষ, অথবা আগেই ব্যবহার হয়ে গেছে। আবার রিসেট লিংক চান।",
            )}
          />
        )}
        {error && <AuthError text={error} />}
        <FormField label={tx("ইমেইল")} htmlFor="login-email" required>
          <input
            id="login-email"
            type="email"
            required
            className="input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </FormField>
        <FormField label={tx("পাসওয়ার্ড")} htmlFor="login-password" required>
          <input
            id="login-password"
            type="password"
            required
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />
        </FormField>
        <button disabled={loading} className="btn-primary w-full">
          {loading ? tx("লগইন হচ্ছে…") : tx("লগইন")}
        </button>
      </form>

      <div className="mt-5 space-y-2 text-center text-sm">
        <p className="text-ink-2">
          {tx("পাসওয়ার্ড মনে নেই?")}{" "}
          <Link href="/forgot-password" className="font-semibold text-brand hover:underline">
            {tx("রিসেট করুন")}
          </Link>
        </p>
        <p className="text-ink-2">
          {tx("নতুন এখানে?")}{" "}
          <Link href="/register" className="font-semibold text-brand hover:underline">
            {tx("অ্যাকাউন্ট তৈরি করুন")}
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
