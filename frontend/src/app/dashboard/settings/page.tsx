"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, ShieldCheck, Smartphone, Trash2 } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/lazy";
import { useTr } from "@/lib/useLang";
import { dbErrorMessage } from "@/lib/dbError";
import { StatusLine, type StatusKind } from "@/components/ui/StatusLine";
import { Card, CardBody } from "@/components/ui/Card";
import { FormField } from "@/components/ui/FormField";
import { SmartImage } from "@/components/ui/SmartImage";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import PushToggle from "@/components/notifications/PushToggle";

// =============================================================
// নিরাপত্তা সেটিংস — ২-স্তরের যাচাই (২FA, TOTP)
// Google Authenticator / Microsoft Authenticator-এর মতো
// অ্যাপে QR স্ক্যান বা ম্যানুয়াল কী যোগ করে চালু করুন
// =============================================================

type TotpFactor = {
  id: string;
  friendly_name?: string | null;
  status: string;
};

export default function SecuritySettingsPage() {
  const { t, lang } = useTr();
  const confirmDialog = useConfirm();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [factors, setFactors] = useState<TotpFactor[]>([]);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ kind: StatusKind; text: string } | null>(null);
  /**
   * মিডলওয়্যারের MFA গেট থেকে `?mfa=required` দিয়ে পাঠানো হয় — সেশন aal1
   * থাকলে এখানেই 2FA চালু/যাচাই করতে হবে, তার আগে ড্যাশবোর্ডে যাওয়া যাবে না।
   */
  const [mfaRequired, setMfaRequired] = useState(false);
  const [aal1, setAal1] = useState(false);
  const [upgradeCode, setUpgradeCode] = useState("");

  const load = useCallback(async () => {
    const supabase = await getBrowserClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }
    const required =
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("mfa") === "required";
    setMfaRequired(required);
    if (required) {
      const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      setAal1(aal?.currentLevel === "aal1");
    }
    const { data, error } = await supabase.auth.mfa.listFactors();
    if (!error && data) {
      setFactors((data.all ?? []) as TotpFactor[]);
    }
    setLoading(false);
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  const verified = factors.find((f) => f.status === "verified");

  const enroll = async () => {
    const supabase = await getBrowserClient();
    if (busy) return;
    setBusy(true);
    setStatus(null);
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp" });
    setBusy(false);
    if (error) {
      setStatus({ kind: "error", text: dbErrorMessage(error, lang) });
      return;
    }
    const factor = data as unknown as {
      id: string;
      totp?: { qr_code?: string; secret?: string; uri?: string };
    };
    setPendingId(factor.id);
    setQrCode(factor.totp?.qr_code ?? null);
    setSecret(factor.totp?.secret ?? factor.totp?.uri ?? null);
    setStatus({
        kind: "info",
        text: t("🔐 QR কোড স্ক্যান করুন — তারপর ৬-সংখ্যার কোড দিয়ে নিশ্চিত করুন।"),
      });
  };

  const verify = async (e: React.FormEvent) => {
    const supabase = await getBrowserClient();
    e.preventDefault();
    if (!pendingId || busy) return;
    if (code.trim().length < 6) {
      setStatus({ kind: "info", text: t("৬-সংখ্যার কোড দিন।") });
      return;
    }
    setBusy(true);
    setStatus(null);
    const { error } = await supabase.auth.mfa.challengeAndVerify({
      factorId: pendingId,
      code: code.trim(),
    });
    setBusy(false);
    if (error) {
      setStatus({ kind: "error", text: dbErrorMessage(error, lang) });
    } else {
      setStatus({ kind: "ok", text: t("২FA সফলভাবে চালু হয়েছে!") });
      setQrCode(null);
      setSecret(null);
      setPendingId(null);
      setCode("");
      // গেট থেকে এলে সেশন এখন aal2 — সরাসরি ড্যাশবোর্ডে।
      if (mfaRequired) {
        router.push("/dashboard");
        return;
      }
      await load();
    }
  };

  /**
   * ইতিমধ্যে চালু 2FA-র কোড দিয়ে বর্তমান সেশন aal1 → aal2 উন্নয়ন।
   * মিডলওয়্যারের গেট এই ধাপটাই চায় (চালু থাকা অ্যাকাউন্টে নতুন লগইন aal1 হয়)।
   */
  const upgradeSession = async (e: React.FormEvent) => {
    const supabase = await getBrowserClient();
    e.preventDefault();
    if (!verified || busy) return;
    if (upgradeCode.trim().length < 6) {
      setStatus({ kind: "info", text: t("৬-সংখ্যার কোড দিন।") });
      return;
    }
    setBusy(true);
    setStatus(null);
    const { error } = await supabase.auth.mfa.challengeAndVerify({
      factorId: verified.id,
      code: upgradeCode.trim(),
    });
    setBusy(false);
    if (error) {
      setStatus({ kind: "error", text: dbErrorMessage(error, lang) });
    } else {
      setStatus({ kind: "ok", text: t("সেশন যাচাই সফল — ড্যাশবোর্ডে যাচ্ছেন।") });
      router.push("/dashboard");
    }
  };

  const unenroll = async () => {
    const supabase = await getBrowserClient();
    if (!verified || busy) return;
    const ok = await confirmDialog({
      title: t("২FA বন্ধ করবেন?"),
      description: t("নিরাপত্তা কমে যাবে — আপনার অ্যাকাউন্ট শুধু পাসওয়ার্ডে সুরক্ষিত থাকবে।"),
      confirmLabel: t("বন্ধ করুন"),
      tone: "danger",
    });
    if (!ok) return;
    setBusy(true);
    const { error } = await supabase.auth.mfa.unenroll({ factorId: verified.id });
    setBusy(false);
    if (error) setStatus({ kind: "error", text: dbErrorMessage(error, lang) });
    else {
      setStatus({ kind: "ok", text: t("২FA বন্ধ করা হয়েছে।") });
      await load();
    }
  };

  if (loading) return <div className="card h-80 animate-pulse" />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 font-display text-2xl font-extrabold tracking-tight text-ink">
          <ShieldCheck className="h-6 w-6 text-brand" />
          {t("নিরাপত্তা সেটিংস")}
        </h1>
        <p className="text-sm text-ink-2">
          {t("অ্যাকাউন্টের নিরাপত্তা বাড়ান — ২-স্তরের যাচাই (২FA) চালু করুন।")}
        </p>
      </div>

      {status && (
        <StatusLine kind={status.kind}>{status.text}</StatusLine>
      )}

      {/* MFA গেটের বাধ্যতামূলক অবস্থা (মিডলওয়্যার থেকে ?mfa=required) */}
      {mfaRequired && aal1 && (
        <StatusLine kind="info">
          {t(
            "⚠️ এই ভূমিকায় ২FA বাধ্যতামূলক — চালু না থাকলে নিচের বোতামে চালু করুন, চালু থাকলে কোড দিয়ে সেশন যাচাই করুন।",
          )}
        </StatusLine>
      )}

      {mfaRequired && aal1 && verified && !pendingId && (
        <Card>
        <CardBody className="space-y-3 p-6">
        <form onSubmit={upgradeSession}>
          <h2 className="flex items-center gap-2 font-semibold text-ink">
            <ShieldCheck className="h-4 w-4 text-brand" />
            {t("সেশন যাচাই — ড্যাশবোর্ডে যাওয়ার আগে কোড দিন।")}
          </h2>
          <p className="text-sm text-ink-2">
            {t("অথেন্টিকেটর অ্যাপে (Google/Microsoft Authenticator) দেখা ৬-সংখ্যার কোডটি লিখুন।")}
          </p>
          <div className="flex flex-wrap items-end gap-3">
            <FormField label={t("অ্যাপের ৬-সংখ্যার কোড")} htmlFor="mfa-upgrade-code" className="w-44">
              <input
                id="mfa-upgrade-code"
                className="input w-44 py-2 text-center tracking-[0.4em]"
                placeholder="১২৩৪৫৬"
                inputMode="numeric"
                maxLength={8}
                autoComplete="one-time-code"
                value={upgradeCode}
                onChange={(e) => setUpgradeCode(e.target.value)}
              />
            </FormField>
            <button disabled={busy} className="btn-primary">
              {busy ? t("যাচাই হচ্ছে…") : t("ড্যাশবোর্ডে যান")}
            </button>
          </div>
        </form>
        </CardBody>
        </Card>
      )}

      {/* ২FA স্ট্যাটাস */}
      <Card>
      <CardBody className="space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className={`flex h-11 w-11 items-center justify-center rounded-2xl ${
                verified
                  ? "bg-success-50 text-success-600 dark:bg-success-500/15"
                  : "bg-surface-2 text-ink-3 dark:bg-surface"
              }`}
            >
              <KeyRound className="h-5 w-5" />
            </span>
            <div>
              <p className="font-semibold text-ink">{t("২-স্তরের যাচাই (২FA)")}</p>
              <p className="text-xs text-ink-3">
                {verified
                  ? t("চালু আছে ✅ — লগইনের সময় অ্যাপ থেকে কোড লাগবে।")
                  : t("বন্ধ আছে — সুপারিশ: চালু রাখুন।")}
              </p>
            </div>
          </div>
          {verified ? (
            <button onClick={unenroll} disabled={busy} className="btn-ghost btn-sm text-blood">
              <Trash2 className="h-4 w-4" />
              {t("২FA বন্ধ করুন")}
            </button>
          ) : (
            !pendingId && (
              <button onClick={enroll} disabled={busy} className="btn-primary btn-sm">
                <Smartphone className="h-4 w-4" />
                {busy ? t("চলছে…") : t("২FA চালু করুন")}
              </button>
            )
          )}
        </div>

        {/* এনরোলমেন্ট: QR + কোড যাচাই */}
        {pendingId && (
          <div className="space-y-4 rounded-2xl bg-surface-2 p-5 dark:bg-surface">
            <ol className="list-decimal space-y-1.5 pl-5 text-sm text-ink-2">
              <li>{t("Google Authenticator বা Microsoft Authenticator অ্যাপ খুলুন।")}</li>
              <li>{t("QR কোড স্ক্যান করুন — অথবা নিচের কী-টি হাতে লিখে যোগ করুন।")}</li>
              <li>{t("অ্যাপে যে ৬-সংখ্যার কোড দেখাবে, সেটি নিচে লিখে নিশ্চিত করুন।")}</li>
            </ol>

            <div className="flex flex-wrap items-center gap-5">
              {qrCode && (
                <div className="relative h-40 w-40 shrink-0 overflow-hidden rounded-2xl border border-line bg-surface p-2">
                  <SmartImage src={qrCode} alt="২FA QR কোড" sizes="160px" className="object-contain" />
                </div>
              )}
              {secret && (
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-ink-2">{t("ম্যানুয়াল কী")}</p>
                  <code className="mt-1 block break-all rounded-xl bg-surface px-3 py-2 text-xs text-ink dark:bg-surface">
                    {secret}
                  </code>
                </div>
              )}
            </div>

            <form onSubmit={verify} className="flex flex-wrap items-center gap-2">
              <input
                className="input w-40 py-2 text-center tracking-[0.4em]"
                placeholder="১২৩৪৫৬"
                inputMode="numeric"
                maxLength={8}
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
              <button disabled={busy} className="btn-primary">
                {busy ? t("যাচাই হচ্ছে…") : t("নিশ্চিত করুন")}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPendingId(null);
                  setQrCode(null);
                  setSecret(null);
                  setCode("");
                }}
                className="btn-ghost"
              >
                {t("বাতিল")}
              </button>
            </form>
          </div>
        )}
        </CardBody>
      </Card>

      {/* লগইন পদ্ধতি */}
      <Card>
      <CardBody className="space-y-3 p-6">
        <h2 className="font-semibold text-ink">{t("লগইন পদ্ধতি")}</h2>
        <ul className="space-y-2 text-sm text-ink-2">
          <li className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-success-500" />
            {t("ইমেইল + পাসওয়ার্ড")}
          </li>
          <li className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-success-500" />
            {t("মোবাইল OTP (SMS)")}
          </li>
        </ul>
        <p className="text-xs text-ink-3">
          {t(
            "পাসওয়ার্ড রিসেট করতে লগইন পাতার “পাসওয়ার্ড ভুলে গেছেন?” ব্যবহার করুন। যেকোনো সমস্যায় সংগঠনের পদাধিকারীদের সাথে যোগাযোগ করুন।",
          )}
        </p>
        </CardBody>
      </Card>

      {/* Web Push (Phase 29) */}
      <PushToggle />
    </div>
  );
}
