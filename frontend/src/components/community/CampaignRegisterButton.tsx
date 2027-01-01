"use client";

// Campaign registration for the public campaigns page.
// Writes go through register_campaign_participation() /
// cancel_campaign_participation(); registration is interest only —
// it never guarantees a donation slot or eligibility.

import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarCheck2, Loader2, X } from "lucide-react";
import { useTr } from "@/lib/useLang";
import { dbErrorMessage } from "@/lib/dbError";
import { getBrowserClient } from "@/lib/supabase/lazy";
import { useToast } from "@/components/Toast";

type Participation = { kind: string; status: string } | null;

export default function CampaignRegisterButton({ campaignId }: { campaignId: string }) {
  const { t: tx, lang } = useTr();
  const toast = useToast();
  const [userId, setUserId] = useState<string | null>(null);
  const [resolved, setResolved] = useState(false);
  const [participation, setParticipation] = useState<Participation>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const supabase = await getBrowserClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!alive) return;
        setUserId(user?.id ?? null);
        if (user) {
          const { data, error } = await supabase
            .from("campaign_participations")
            .select("kind, status")
            .eq("campaign_id", campaignId)
            .eq("user_id", user.id)
            .maybeSingle();
          if (!alive) return;
          if (!error && data && data.status !== "cancelled") setParticipation(data);
        }
      } catch {
        /* migration may not be applied yet — registration stays unavailable */
      } finally {
        if (alive) setResolved(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, [campaignId]);

  const register = async (kind: "donor" | "volunteer") => {
    if (busy || !userId) return;
    setBusy(true);
    try {
      const supabase = await getBrowserClient();
      const { error } = await supabase.rpc("register_campaign_participation", {
        p_campaign_id: campaignId,
        p_kind: kind,
      });
      if (error) throw error;
      setParticipation({ kind, status: "registered" });
      toast("success", tx("Registered for this campaign."));
    } catch (err) {
      toast("error", dbErrorMessage(err as { code?: string; message?: string }, lang));
    } finally {
      setBusy(false);
    }
  };

  const cancel = async () => {
    if (busy || !userId) return;
    setBusy(true);
    try {
      const supabase = await getBrowserClient();
      const { error } = await supabase.rpc("cancel_campaign_participation", {
        p_campaign_id: campaignId,
      });
      if (error) throw error;
      setParticipation(null);
      toast("success", tx("Registration cancelled."));
    } catch (err) {
      toast("error", dbErrorMessage(err as { code?: string; message?: string }, lang));
    } finally {
      setBusy(false);
    }
  };

  if (!resolved) return null;

  if (!userId) {
    return (
      <Link href={`/login?next=${encodeURIComponent("/campaigns")}`} className="btn-outline min-h-11">
        <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />
        {tx("Log in to register")}
      </Link>
    );
  }

  if (participation) {
    return (
      <span className="inline-flex flex-wrap items-center gap-2">
        <span className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-emerald-50 px-3 text-sm font-bold text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/10">
          <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />
          {participation.kind === "volunteer" ? tx("Registered as volunteer") : tx("Registered as donor")}
        </span>
        <button type="button" disabled={busy} onClick={() => void cancel()} className="inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-sm font-semibold text-blood hover:bg-blood-50 dark:hover:bg-blood-950/60">
          <X className="h-4 w-4" aria-hidden="true" />
          {tx("Cancel registration")}
        </button>
      </span>
    );
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button type="button" disabled={busy} onClick={() => void register("donor")} className="btn-blood min-h-11">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />}
        {tx("Register as donor")}
      </button>
      <button type="button" disabled={busy} onClick={() => void register("volunteer")} className="btn-outline min-h-11">
        {tx("Join as volunteer")}
      </button>
    </span>
  );
}
