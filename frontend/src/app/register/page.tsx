"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { AuthShell, AuthError, AuthSuccess } from "@/components/auth/AuthShell";
import { useTr } from "@/lib/useLang";
import { authErrorMessage } from "@/lib/authError";
import { MIN_PASSWORD_LENGTH, passwordProblem } from "@/lib/password-policy";

export default function RegisterPage() {
  const { t: tx, lang } = useTr();
  const supabase = createClient();
  const router = useRouter();
  const searchParams = useSearchParams();
  // আমন্ত্রণ লিংক থেকে এলে নিবন্ধনের পরে সেখানেই ফিরবে (বাহ্যিক URL নয়)।
  const next = (() => {
    const raw = searchParams.get("next") ?? "";
    return raw.startsWith("/") && !raw.startsWith("//") ? raw : "/";
  })();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    const pwProblem = passwordProblem(password);
    if (pwProblem) {
      setError(tx(pwProblem));
      return;
    }
    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName, phone } },
    });
    setLoading(false);

    if (error) {
      setError(authErrorMessage(error, lang));
      return;
    }

    // ইমেইল কনফার্মেশন চালু থাকলে বার্তা দেখানো; নাহলে সরাসরি লগইন
    if (data.user && !data.session) {
      setInfo(tx("ইমেইলে ভেরিফিকেশন লিংক পাঠানো হয়েছে। ইমেইল কনফার্ম করে লগইন করুন।"));
    } else if (data.session) {
      router.push(next);
      router.refresh();
    }
  };

  return (
    <AuthShell title={tx("অ্যাকাউন্ট তৈরি করুন")} subtitle={tx("রক্তদান সমিতিতে যুক্ত হোন")}>
      <form onSubmit={submit} className="space-y-4">
        {error && <AuthError text={error} />}
        {info && <AuthSuccess text={info} />}

        <div>
          <label htmlFor="reg-name" className="label">{tx("পুরো নাম")}</label>
          <input
            id="reg-name"
            required
            className="input"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder={tx("আপনার নাম")}
          />
        </div>
        <div>
          <label htmlFor="reg-phone" className="label">{tx("মোবাইল নম্বর")}</label>
          <input
            id="reg-phone"
            required
            className="input"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="01XXXXXXXXX"
          />
        </div>
        <div>
          <label htmlFor="reg-email" className="label">{tx("ইমেইল")}</label>
          <input
            id="reg-email"
            type="email"
            required
            className="input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>
        <div>
          <label htmlFor="reg-password" className="label">{tx("পাসওয়ার্ড")}</label>
          <input
            id="reg-password"
            type="password"
            required
            minLength={MIN_PASSWORD_LENGTH}
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={tx("কমপক্ষে ৮ অক্ষর")}
          />
        </div>

        <button disabled={loading} className="btn-primary w-full">
          {loading ? tx("তৈরি হচ্ছে…") : tx("অ্যাকাউন্ট তৈরি করুন")}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-ink-2">
        {tx("আগে থেকে অ্যাকাউন্ট আছে?")}{" "}
        <Link href="/login" className="font-semibold text-brand hover:underline">
          {tx("লগইন করুন")}
        </Link>
      </p>
    </AuthShell>
  );
}
