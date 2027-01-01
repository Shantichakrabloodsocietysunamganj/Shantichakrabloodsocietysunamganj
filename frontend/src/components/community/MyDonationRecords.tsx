"use client";

// =============================================================
//  Donation records with the phase23 trust flow:
//  requester confirmation -> staff review -> verified history ->
//  QR certificate (verified records only). All reads/writes go
//  through security-definer RPCs; no phone numbers are exposed.
// =============================================================

import { useCallback, useEffect, useState } from "react";
import { Award, Check, Loader2, X } from "lucide-react";
import { useTr } from "@/lib/useLang";
import { dbErrorMessage } from "@/lib/dbError";
import { fmtDate } from "@/lib/format";
import { getBrowserClient } from "@/lib/supabase/lazy";
import { useToast } from "@/components/Toast";
import { Card } from "@/components/ui/Card";
import BloodGroupBadge from "@/components/BloodGroupBadge";
import DonationCertificate from "@/components/community/DonationCertificate";
import {
  verificationStatusLabel,
  type MyDonationRecord,
} from "@/lib/community";

export default function MyDonationRecords() {
  const { t: tx, lang } = useTr();
  const toast = useToast();
  const [records, setRecords] = useState<MyDonationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [openCertId, setOpenCertId] = useState<string | null>(null);
  const [tokens, setTokens] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    try {
      const supabase = await getBrowserClient();
      const { data, error } = await supabase.rpc("get_my_donation_records", {
        p_limit: 20,
      });
      if (error || !Array.isArray(data)) return;
      setRecords(data as MyDonationRecord[]);
    } catch {
      /* panel simply stays empty */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const confirmByRequester = async (id: string) => {
    if (busyId) return;
    setBusyId(id);
    try {
      const supabase = await getBrowserClient();
      const { error } = await supabase.rpc("confirm_donation_by_requester", {
        p_donation_id: id,
      });
      if (error) throw error;
      toast("success", tx("Confirmed. This record is now awaiting admin review."));
      await load();
    } catch (err) {
      toast("error", dbErrorMessage(err as { code?: string; message?: string }, lang));
    } finally {
      setBusyId(null);
    }
  };

  const review = async (id: string, status: "verified" | "rejected") => {
    if (busyId) return;
    setBusyId(id);
    try {
      const supabase = await getBrowserClient();
      const { error } = await supabase.rpc("review_donation_record", {
        p_donation_id: id,
        p_verification_status: status,
      });
      if (error) throw error;
      toast(
        "success",
        status === "verified"
          ? tx("Donation verified.")
          : tx("Donation record rejected."),
      );
      await load();
    } catch (err) {
      toast("error", dbErrorMessage(err as { code?: string; message?: string }, lang));
    } finally {
      setBusyId(null);
    }
  };

  const openCertificate = async (rec: MyDonationRecord) => {
    if (openCertId === rec.id) {
      setOpenCertId(null);
      return;
    }
    if (rec.qr_token) {
      setTokens((prev) => ({ ...prev, [rec.id]: rec.qr_token as string }));
      setOpenCertId(rec.id);
      return;
    }
    if (busyId) return;
    setBusyId(rec.id);
    try {
      const supabase = await getBrowserClient();
      const { data, error } = await supabase.rpc("issue_donation_certificate", {
        p_donation_id: rec.id,
      });
      if (error) throw error;
      const token =
        data && typeof data === "object"
          ? String((data as Record<string, unknown>).qr_token ?? "")
          : "";
      if (!token) throw new Error("Certificate could not be issued.");
      setTokens((prev) => ({ ...prev, [rec.id]: token }));
      setOpenCertId(rec.id);
      toast("success", tx("Certificate issued."));
    } catch (err) {
      toast("error", dbErrorMessage(err as { code?: string; message?: string }, lang));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Card className="mt-5 p-5">
      <h2 className="font-display text-title-xs font-bold text-ink">
        {tx("Donation records & certificates")}
      </h2>
      <p className="mt-1 text-sm text-ink-2">
        {tx("Confirm donations for your requests, track verification, and download your verified certificates.")}
      </p>

      {loading ? (
        <p className="flex items-center gap-2 py-5 text-sm text-ink-2">
          <Loader2 size={16} className="animate-spin" aria-hidden />
          {tx("Loading donation records…")}
        </p>
      ) : records.length === 0 ? (
        <p className="py-5 text-sm text-ink-2">
          {tx("No donation records yet. Verified donations you submit or receive will appear here.")}
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {records.map((rec) => (
            <li key={rec.id} className="rounded-xl bg-surface-2 px-3.5 py-3">
              <div className="flex flex-wrap items-center gap-2">
                {rec.blood_group && <BloodGroupBadge group={rec.blood_group} size="sm" />}
                <span className="text-sm font-semibold text-ink">
                  {rec.donated_at ? fmtDate(rec.donated_at, lang) : "—"}
                </span>
                <span className="chip min-h-11">
                  {verificationStatusLabel(rec.verification_status, lang)}
                </span>
                {rec.units ? (
                  <span className="text-xs text-ink-3">
                    {rec.units} {tx("unit(s)")}
                  </span>
                ) : null}
              </div>
              {(rec.location || rec.hospital_or_org) && (
                <p className="mt-1 break-words text-xs text-ink-3">
                  {[rec.hospital_or_org, rec.location].filter(Boolean).join(" · ")}
                </p>
              )}

              <div className="mt-2.5 flex flex-wrap gap-2">
                {rec.can_confirm && (
                  <button
                    type="button"
                    disabled={busyId === rec.id}
                    onClick={() => confirmByRequester(rec.id)}
                    className="btn-outline min-h-11 px-3 text-xs"
                  >
                    {busyId === rec.id ? (
                      <Loader2 size={14} className="animate-spin" aria-hidden />
                    ) : (
                      <Check size={14} aria-hidden />
                    )}
                    {tx("Confirm this donation")}
                  </button>
                )}
                {rec.can_review && (
                  <>
                    <button
                      type="button"
                      disabled={busyId === rec.id}
                      onClick={() => review(rec.id, "verified")}
                      className="btn-outline min-h-11 px-3 text-xs"
                    >
                      <Check size={14} aria-hidden />
                      {tx("Verify")}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === rec.id}
                      onClick={() => review(rec.id, "rejected")}
                      className="btn-outline min-h-11 px-3 text-xs"
                    >
                      <X size={14} aria-hidden />
                      {tx("Reject")}
                    </button>
                  </>
                )}
                {rec.verification_status === "verified" && (
                  <button
                    type="button"
                    disabled={busyId === rec.id}
                    onClick={() => openCertificate(rec)}
                    className="btn-blood min-h-11 px-3 text-xs"
                  >
                    {busyId === rec.id ? (
                      <Loader2 size={14} className="animate-spin" aria-hidden />
                    ) : (
                      <Award size={14} aria-hidden />
                    )}
                    {openCertId === rec.id
                      ? tx("Hide certificate")
                      : rec.qr_token
                        ? tx("View certificate")
                        : tx("Get certificate")}
                  </button>
                )}
              </div>

              {openCertId === rec.id && tokens[rec.id] && (
                <div className="mt-3">
                  <DonationCertificate token={tokens[rec.id]} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
