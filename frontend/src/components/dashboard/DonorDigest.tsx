"use client";

// =============================================================
//  Signed-in donor digest (phase26): open requests matching the
//  donor's blood group near their saved area, donations awaiting
//  their confirmation, and unread private messages — all from
//  existing phone-free projections/RPCs. Availability shown here
//  is a contact preference only, never medical eligibility.
// =============================================================

import { useEffect, useState } from "react";
import Link from "next/link";
import { BadgeCheck, Droplets, MessageCircle } from "lucide-react";
import { useTr } from "@/lib/useLang";
import { fmtDate } from "@/lib/format";
import { getBrowserClient } from "@/lib/supabase/lazy";
import { Card } from "@/components/ui/Card";
import BloodGroupBadge from "@/components/BloodGroupBadge";
import { BLOOD_COMPATIBILITY } from "@/data/constants";
import {
  proximityLabel,
  proximityTier,
  type MyConversation,
  type MyDonationRecord,
} from "@/lib/community";
import type { Donor, PublicBloodRequest } from "@/lib/types";

type DigestRequest = Pick<
  PublicBloodRequest,
  "id" | "blood_group" | "units_needed" | "hospital" | "district" | "upazila" | "needed_date" | "status"
>;

export default function DonorDigest({ donor }: { donor: Donor }) {
  const { t: tx, lang } = useTr();
  const [requests, setRequests] = useState<DigestRequest[]>([]);
  const [pendingConfirmations, setPendingConfirmations] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const supabase = await getBrowserClient();
        const recipientGroups =
          BLOOD_COMPATIBILITY[donor.blood_group]?.canDonateTo ?? [donor.blood_group];

        const [reqRes, donRes, convRes] = await Promise.all([
          supabase
            .from("public_blood_requests")
            .select("id, blood_group, units_needed, hospital, district, upazila, needed_date, status")
            .in("blood_group", recipientGroups)
            .in("status", ["approved", "responding"])
            .order("needed_date", { ascending: true })
            .limit(12),
          supabase.rpc("get_my_donation_records", { p_limit: 50 }),
          supabase.rpc("get_my_conversations", {}),
        ]);

        if (!alive) return;

        if (!reqRes.error && Array.isArray(reqRes.data)) {
          const rows = reqRes.data as DigestRequest[];
          rows.sort((a, b) => {
            const ta = proximityTier(a.district, a.upazila, donor.district, donor.upazila) ?? 2;
            const tb = proximityTier(b.district, b.upazila, donor.district, donor.upazila) ?? 2;
            return ta - tb;
          });
          setRequests(rows.slice(0, 4));
        }

        if (!donRes.error && Array.isArray(donRes.data)) {
          setPendingConfirmations(
            (donRes.data as MyDonationRecord[]).filter((r) => r.can_confirm).length,
          );
        }

        if (!convRes.error && Array.isArray(convRes.data)) {
          setUnreadMessages(
            (convRes.data as MyConversation[]).reduce(
              (sum, c) => sum + (c.unread_count ?? 0),
              0,
            ),
          );
        }
      } catch {
        /* digest is a convenience panel — failures leave it quiet */
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [donor.blood_group, donor.district, donor.upazila]);

  const donatedRecently = (() => {
    if (!donor.last_donation_date) return false;
    const last = new Date(`${donor.last_donation_date}T00:00:00`).getTime();
    if (Number.isNaN(last)) return false;
    return Date.now() - last < 90 * 24 * 60 * 60 * 1000;
  })();

  return (
    <Card className="mb-6 p-5">
      <h2 className="flex items-center gap-2 font-display text-base font-bold text-ink">
        <Droplets size={18} className="text-brand" aria-hidden="true" />
        {tx("Your donor digest")}
      </h2>

      {loading ? (
        <p className="mt-3 text-sm text-ink-2">{tx("Loading your digest…")}</p>
      ) : (
        <>
          <p className="mt-3 text-xs font-semibold text-ink-3">
            {tx("Blood requests matching your group near you")}
          </p>
          {requests.length === 0 ? (
            <p className="mt-1.5 text-sm text-ink-2">
              {tx("No matching requests right now. We will alert you in-app when one appears.")}
            </p>
          ) : (
            <ul className="mt-2 space-y-2">
              {requests.map((r) => {
                const tier = proximityTier(r.district, r.upazila, donor.district, donor.upazila);
                return (
                  <li key={r.id}>
                    <Link
                      href={`/requests/${r.id}`}
                      className="flex flex-wrap items-center gap-2 rounded-xl bg-surface-2 px-3.5 py-3 transition hover:ring-1 hover:ring-brand-200"
                    >
                      <BloodGroupBadge group={r.blood_group} size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-ink">
                          {r.hospital}
                        </span>
                        <span className="block truncate text-xs text-ink-3">
                          {r.upazila} · {r.district} · {fmtDate(r.needed_date, lang)}
                          {r.units_needed ? ` · ${r.units_needed} ${tx("unit(s)")}` : ""}
                        </span>
                      </span>
                      {tier !== null && tier < 2 && (
                        <span className="chip min-h-9">{proximityLabel(tier, lang)}</span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}

          {donatedRecently && (
            <p className="mt-3 rounded-xl bg-surface-2 px-3.5 py-2.5 text-xs leading-relaxed text-ink-2">
              {tx("You donated recently. Please follow your doctor's guidance on safe donation spacing — availability here is never a medical decision.")}
            </p>
          )}

          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <Link
              href="/profile"
              className="flex items-center gap-2.5 rounded-xl bg-surface-2 px-3.5 py-3 transition hover:ring-1 hover:ring-brand-200"
            >
              <BadgeCheck size={18} className="shrink-0 text-brand" aria-hidden="true" />
              <span className="text-sm text-ink">
                {tx("Donations awaiting your confirmation")}:{" "}
                <strong>{pendingConfirmations}</strong>
              </span>
            </Link>
            <Link
              href="/messages"
              className="flex items-center gap-2.5 rounded-xl bg-surface-2 px-3.5 py-3 transition hover:ring-1 hover:ring-brand-200"
            >
              <MessageCircle size={18} className="shrink-0 text-brand" aria-hidden="true" />
              <span className="text-sm text-ink">
                {tx("Unread messages")}: <strong>{unreadMessages}</strong>
              </span>
            </Link>
          </div>
        </>
      )}
    </Card>
  );
}
