"use client";

// =============================================================
//  Verified-donation certificate (phase23).
//  Data comes from get_public_donation_certificate() — the QR code
//  itself carries only the verify URL (no personal data). The same
//  component renders on the owner's profile and can be printed to
//  PDF from the browser ("Print / Save as PDF").
// =============================================================

import { useEffect, useState } from "react";
import { BadgeCheck, Loader2, Printer } from "lucide-react";
import { useTr } from "@/lib/useLang";
import { fmtDate } from "@/lib/format";
import { getBrowserClient } from "@/lib/supabase/lazy";
import PublicRecordQr from "@/components/PublicRecordQr";
import type { PublicDonationCertificate } from "@/lib/community";

export default function DonationCertificate({
  token,
  initial,
}: {
  token: string;
  initial?: PublicDonationCertificate | null;
}) {
  const { t: tx, lang } = useTr();
  const [cert, setCert] = useState<PublicDonationCertificate | null>(
    initial ?? null,
  );
  const [loading, setLoading] = useState(!initial);
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
    if (initial) return;
    let alive = true;
    (async () => {
      try {
        const supabase = await getBrowserClient();
        const { data, error } = await supabase.rpc(
          "get_public_donation_certificate",
          { p_token: token },
        );
        if (!alive) return;
        if (!error && data && typeof data === "object") {
          setCert(data as PublicDonationCertificate);
        }
      } catch {
        /* leave cert null — rendered as unavailable below */
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [token, initial]);

  if (loading) {
    return (
      <p className="flex items-center gap-2 py-6 text-sm text-ink-2">
        <Loader2 size={16} className="animate-spin" aria-hidden />
        {tx("Loading certificate…")}
      </p>
    );
  }

  if (!cert) {
    return (
      <p className="py-6 text-sm text-ink-2">
        {tx("Certificate not available. Only verified donation records can be viewed here.")}
      </p>
    );
  }

  const verifyUrl = `${origin}/verify/${cert.qr_token}`;

  return (
    <div className="rounded-2xl border-2 border-brand-100 bg-surface p-5 sm:p-8" data-certificate>
      <div className="text-center">
        <p className="font-display text-lg font-bold text-blood sm:text-xl">
          {lang === "en" ? "Shantichakra Blood Society" : "শান্তিচক্র রক্তদান সংস্থা"}
        </p>
        <p className="mt-1 text-xs tracking-wide text-ink-3">{tx("Certificate of appreciation")}</p>
      </div>

      <div className="mt-6 space-y-3 text-center">
        <p className="text-sm text-ink-2">{tx("Proudly presented to")}</p>
        <p className="block font-display text-2xl font-bold text-ink">
          {cert.donor_name ?? "—"}
        </p>
        <p className="mx-auto max-w-md text-sm leading-relaxed text-ink-2">
          {tx("for generously donating blood")}
          {cert.donated_on ? ` · ${fmtDate(cert.donated_on, lang)}` : ""}
        </p>
        <p className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
          <BadgeCheck size={14} aria-hidden />
          {tx("Verified donation")}
        </p>
      </div>

      <div className="mt-6 flex flex-col items-center gap-5 sm:flex-row sm:justify-between">
        <div className="space-y-1 text-sm">
          <p>
            <span className="text-ink-3">{tx("Certificate ID")}: </span>
            <span className="font-semibold text-ink">{cert.certificate_id ?? "—"}</span>
          </p>
          <p>
            <span className="text-ink-3">{tx("Donation date")}: </span>
            <span className="font-semibold text-ink">
              {cert.donated_on ? fmtDate(cert.donated_on, lang) : "—"}
            </span>
          </p>
          {cert.verified_at && (
            <p>
              <span className="text-ink-3">{tx("Verified on")}: </span>
              <span className="font-semibold text-ink">
                {fmtDate(cert.verified_at, lang)}
              </span>
            </p>
          )}
        </div>
        <div className="text-center">
          <PublicRecordQr value={verifyUrl} label={tx("QR code to verify this certificate")} />
          <p className="mt-1 max-w-[170px] text-[11px] leading-snug text-ink-3">
            {tx("Scan to verify this certificate online")}
          </p>
        </div>
      </div>

      <div className="mt-8 flex items-end justify-between gap-4">
        <div className="w-44 border-t border-ink-3 pt-1.5 text-xs text-ink-3">
          {tx("Authorized signature")}
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="btn-outline min-h-11 shrink-0 print:hidden"
        >
          <Printer size={15} aria-hidden />
          {tx("Print / save as PDF")}
        </button>
      </div>
    </div>
  );
}
