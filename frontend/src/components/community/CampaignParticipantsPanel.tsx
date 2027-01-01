"use client";

// =============================================================
//  Campaign registrations for organizers (phase21), shown inside
//  the admin campaign cards. Reads via get_campaign_participants()
//  (organizer-only, phone-free) and marks attendance through
//  update_campaign_participation_status(); the participant is
//  notified by the database when marked attended.
// =============================================================

import { useState } from "react";
import { BadgeCheck, Check, Loader2, Undo2, Users } from "lucide-react";
import { useTr } from "@/lib/useLang";
import { dbErrorMessage } from "@/lib/dbError";
import { getBrowserClient } from "@/lib/supabase/lazy";
import { useToast } from "@/components/Toast";
import { Avatar } from "@/components/ui/Avatar";
import BloodGroupBadge from "@/components/BloodGroupBadge";
import { fmtDate } from "@/lib/format";
import {
  participationKindLabel,
  participationStatusLabel,
  type CampaignParticipantLite,
} from "@/lib/community";

export default function CampaignParticipantsPanel({ campaignId }: { campaignId: string }) {
  const { t: tx, lang } = useTr();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [items, setItems] = useState<CampaignParticipantLite[]>([]);

  const load = async () => {
    setFailed(false);
    try {
      const supabase = await getBrowserClient();
      const { data, error } = await supabase.rpc("get_campaign_participants", {
        p_campaign_id: campaignId,
      });
      if (error) throw error;
      setItems((data ?? []) as CampaignParticipantLite[]);
      setLoaded(true);
    } catch {
      setFailed(true);
      setLoaded(true);
    }
  };

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next && !loaded) void load();
  };

  const setStatus = async (id: string, status: "registered" | "attended") => {
    if (busyId) return;
    setBusyId(id);
    try {
      const supabase = await getBrowserClient();
      const { error } = await supabase.rpc("update_campaign_participation_status", {
        p_participation_id: id,
        p_status: status,
      });
      if (error) throw error;
      setItems((prev) => prev.map((r) => (r.participation_id === id ? { ...r, status } : r)));
      toast("success", tx("Attendance updated"));
    } catch (err) {
      toast("error", dbErrorMessage(err as { code?: string; message?: string }, lang));
    } finally {
      setBusyId(null);
    }
  };

  const registered = items.filter((r) => r.status === "registered").length;
  const attended = items.filter((r) => r.status === "attended").length;
  const volunteers = items.filter((r) => r.kind === "volunteer" && r.status !== "cancelled").length;
  const num = (n: number) => n.toLocaleString(lang === "en" ? "en-US" : "bn-BD");

  return (
    <div>
      <button type="button" onClick={toggle} aria-expanded={open} className="btn-ghost btn-sm inline-flex items-center gap-1.5 text-xs">
        <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
        {tx("Campaign registrations")}
      </button>

      {open && (
        <div className="mt-2 border-t border-line pt-3">
          {failed ? (
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm text-ink-2">{tx("Registrations could not be loaded. Please try again.")}</p>
              <button type="button" onClick={() => void load()} className="btn-outline min-h-11">
                {tx("Try again")}
              </button>
            </div>
          ) : !loaded ? (
            <p className="flex items-center gap-2 text-sm text-ink-3" role="status">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              {tx("Campaign registrations")}
            </p>
          ) : items.length === 0 ? (
            <p className="text-sm text-ink-3">{tx("No registrations yet")}</p>
          ) : (
            <>
              <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold text-ink-2">
                <span>{participationStatusLabel("registered", lang)}: {num(registered)}</span>
                <span>{participationStatusLabel("attended", lang)}: {num(attended)}</span>
                <span>{participationKindLabel("volunteer", lang)}: {num(volunteers)}</span>
              </p>
              <ul className="mt-3 space-y-2">
                {items.map((r) => {
                  const busy = busyId === r.participation_id;
                  return (
                    <li key={r.participation_id} className="flex flex-wrap items-center gap-2.5 rounded-xl bg-surface-2 px-3 py-2">
                      <Avatar name={r.participant_name ?? ""} src={r.avatar_url} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-ink">
                          <span className="break-words">{r.participant_name ?? tx("Community member")}</span>
                          {r.is_verified_donor && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-brand">
                              <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                              {tx("Verified donor")}
                            </span>
                          )}
                        </p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-ink-3">
                          <span>{participationKindLabel(r.kind, lang)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{participationStatusLabel(r.status, lang)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{fmtDate(r.created_at, lang)}</span>
                        </p>
                      </div>
                      {r.blood_group && <BloodGroupBadge group={r.blood_group} size="sm" />}
                      {r.status === "registered" && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void setStatus(r.participation_id, "attended")}
                          className="btn-primary min-h-11"
                        >
                          {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Check className="h-4 w-4" aria-hidden="true" />}
                          {tx("Mark attended")}
                        </button>
                      )}
                      {r.status === "attended" && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void setStatus(r.participation_id, "registered")}
                          className="btn-outline min-h-11"
                        >
                          {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Undo2 className="h-4 w-4" aria-hidden="true" />}
                          {tx("Undo attendance")}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
}
