"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  LogIn,
  Mail,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/lazy";
import { useTr } from "@/lib/useLang";
import { dbErrorMessage } from "@/lib/dbError";
import { bnDate } from "@/lib/format";
import { roleLabelBn } from "@/lib/roles";
import { StatusLine, type StatusKind } from "@/components/ui/StatusLine";
import { Card, CardBody } from "@/components/ui/Card";

type Peek = {
  role: string;
  org_name: string | null;
  invited_by_name: string | null;
  expires_at: string;
  masked_contact: string;
  state: "pending" | "accepted" | "revoked" | "expired";
};

export default function InviteAccept({
  token,
  peek,
  invalid,
  signedIn,
}: {
  token: string;
  peek: Peek | null;
  invalid: boolean;
  signedIn: boolean;
}) {
  const { t: tx, lang } = useTr();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ kind: StatusKind; text: string } | null>(null);
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    void (async () => {
      const supabase = await getBrowserClient();
      const { data } = await supabase.auth.getUser();
      if (!cancelled) setEmail(data.user?.email ?? null);
    })();
    return () => {
      cancelled = true;
    };
  }, [signedIn]);

  const accept = async () => {
    const supabase = await getBrowserClient();
    if (busy) return;
    setBusy(true);
    setStatus(null);
    const { error } = await supabase.rpc("accept_invitation", { p_token: token });
    setBusy(false);
    if (error) {
      setStatus({ kind: "error", text: dbErrorMessage(error, lang) });
      return;
    }
    setStatus({
      kind: "ok",
      text: tx("আপনার পদ সক্রিয় হয়েছে। ড্যাশবোর্ডে নিয়ে যাওয়া হচ্ছে…"),
    });
    router.push("/dashboard");
    router.refresh();
  };

  const state = peek?.state ?? "pending";
  const nextParam = encodeURIComponent(`/invite/${token}`);

  return (
    <div className="container-page flex min-h-[70vh] items-center justify-center py-10">
      <Card className="w-full max-w-lg p-6 sm:p-8">
        <CardBody>
        <div className="text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-tint text-on-tint">
            <UserPlus className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="mt-4 font-display text-xl font-extrabold text-ink">
            {tx("আপনাকে আমন্ত্রণ জানানো হয়েছে")}
          </h1>
          <p className="mt-1 text-sm text-ink-2">
            {tx("শান্তিচক্র ব্লাড সোসাইটি, সুনামগঞ্জ")}
          </p>
        </div>

        {invalid ? (
          <StatusLine kind="error">
            {tx("এই আমন্ত্রণ লিংকটি বৈধ নয় বা আর পাওয়া যাচ্ছে না।")}
          </StatusLine>
        ) : (
          <>
            <dl className="mt-6 space-y-3 rounded-xl bg-surface-2 p-4">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-xs text-ink-3">{tx("পদ")}</dt>
                <dd className="rounded-full bg-tint px-2.5 py-1 text-xs font-bold text-on-tint">
                  {tx(roleLabelBn(peek?.role))}
                </dd>
              </div>
              {peek?.org_name && (
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-xs text-ink-3">{tx("সহযোগী সংগঠন")}</dt>
                  <dd className="flex items-center gap-1 text-sm font-semibold text-ink">
                    <Building2 className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                    {peek.org_name}
                  </dd>
                </div>
              )}
              <div className="flex items-center justify-between gap-3">
                <dt className="text-xs text-ink-3">{tx("আমন্ত্রণ পাঠিয়েছেন")}</dt>
                <dd className="text-sm text-ink-2">{peek?.invited_by_name ?? "—"}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-xs text-ink-3">{tx("যাকে পাঠানো হয়েছে")}</dt>
                <dd className="flex items-center gap-1 text-sm text-ink-2">
                  <Mail className="h-3.5 w-3.5 text-ink-3" aria-hidden="true" />
                  {peek?.masked_contact}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-xs text-ink-3">{tx("মেয়াদ")}</dt>
                <dd className="flex items-center gap-1 text-sm text-ink-2">
                  <Clock className="h-3.5 w-3.5 text-ink-3" aria-hidden="true" />
                  {peek ? bnDate(new Date(peek.expires_at), lang) : "—"}
                </dd>
              </div>
            </dl>

            {state !== "pending" && (
              <div className="mt-4">
                <StatusLine kind={state === "accepted" ? "ok" : "error"}>
                  {state === "accepted"
                    ? tx("এই আমন্ত্রণ ইতিমধ্যে গ্রহণ করা হয়েছে।")
                    : state === "expired"
                      ? tx("এই আমন্ত্রণের মেয়াদ শেষ হয়েছে — নতুন লিংক চেয়ে নিন।")
                      : tx("এই আমন্ত্রণ বাতিল করা হয়েছে।")}
                </StatusLine>
              </div>
            )}

            {status && (
              <div className="mt-4">
                <StatusLine kind={status.kind}>{status.text}</StatusLine>
              </div>
            )}

            {state === "pending" && (
              <div className="mt-5">
                {signedIn ? (
                  <>
                    <p className="mb-3 text-xs leading-relaxed text-ink-3">
                      {tx("লগইন করা আছে")}
                      {email ? `: ${email}` : ""} —{" "}
                      {tx("গ্রহণ করলে আপনার অ্যাকাউন্টে এই পদ সক্রিয় হবে।")}
                    </p>
                    <button
                      type="button"
                      onClick={() => void accept()}
                      disabled={busy}
                      className="btn-primary min-h-12 w-full"
                    >
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      {busy ? tx("সক্রিয় হচ্ছে…") : tx("আমন্ত্রণ গ্রহণ করুন")}
                    </button>
                    <p className="mt-2 text-center text-[11px] text-ink-3">
                      {tx(
                        "ভুল অ্যাকাউন্টে লগইন করেছেন? আগে লগআউট করে সঠিক অ্যাকাউন্টে ঢুকুন।",
                      )}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="mb-3 text-xs leading-relaxed text-ink-3">
                      {tx(
                        "গ্রহণ করতে আগে লগইন করুন। অ্যাকাউন্ট না থাকলে আমন্ত্রণে দেওয়া ইমেইল/ফোন দিয়ে নিবন্ধন করুন। গ্রহণের সময় আমন্ত্রণের যোগাযোগের তথ্য অ্যাকাউন্টের সঙ্গে মিলতে হবে।",
                      )}
                    </p>
                    <Link
                      href={`/login?next=${nextParam}`}
                      className="btn-primary min-h-12 w-full"
                    >
                      <LogIn className="h-4 w-4" aria-hidden="true" />
                      {tx("লগইন করুন")}
                    </Link>
                    <Link
                      href={`/register?next=${nextParam}`}
                      className="btn-outline mt-2 min-h-12 w-full"
                    >
                      {tx("নতুন অ্যাকাউন্ট খুলুন")}
                    </Link>
                  </>
                )}
              </div>
            )}
          </>
        )}

        <p className="mt-5 flex items-start gap-1.5 text-[11px] leading-relaxed text-ink-3">
          <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
          {tx(
            "এই লিংকটি একবার ব্যবহারের জন্য তৈরি। গ্রহণের সময় অ্যাকাউন্টের যোগাযোগের তথ্য আমন্ত্রণে দেওয়া তথ্যের সঙ্গে মিলতে হবে। লিংকটি গোপন রাখুন।",
          )}
        </p>

        {state === "accepted" && (
          <Link href="/dashboard" className="btn-outline mt-4 min-h-11 w-full">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            {tx("ড্যাশবোর্ডে যান")}
          </Link>
        )}
      </CardBody>
      </Card>
    </div>
  );
}
