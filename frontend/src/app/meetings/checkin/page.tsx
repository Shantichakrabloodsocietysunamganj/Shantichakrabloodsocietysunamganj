"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, CheckCircle2, MapPin } from "lucide-react";
import { Card, CardBody } from "@/components/ui/Card";
import { Callout } from "@/components/ui/Callout";
import { useTr } from "@/lib/useLang";
import { fmtDate } from "@/lib/format";
import { checkInWithToken, fetchMeetingByCheckinToken } from "@/lib/org-data";

type MeetingInfo = {
  id: string;
  title: string;
  starts_at: string;
  location: string | null;
};

export default function MeetingCheckinPage() {
  const { t: tx, lang } = useTr();
  const [token, setToken] = useState("");
  const [meeting, setMeeting] = useState<MeetingInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [signedIn, setSignedIn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [doneTitle, setDoneTitle] = useState<string | null>(null);

  const boot = useCallback(async () => {
    const t = new URLSearchParams(window.location.search).get("token") ?? "";
    setToken(t);
    if (!t) {
      setLoading(false);
      return;
    }
    const [info] = await Promise.all([fetchMeetingByCheckinToken(t)]);
    setMeeting(info);
    const { getBrowserClient } = await import("@/lib/supabase/lazy");
    const supabase = await getBrowserClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    setSignedIn(!!user);
    setLoading(false);
  }, []);

  useEffect(() => {
    boot();
  }, [boot]);

  async function doCheckin() {
    setBusy(true);
    setError("");
    const res = await checkInWithToken(token);
    setBusy(false);
    if (!res.ok) {
      setError(res.error ?? tx("চেক-ইন করা যায়নি।"));
      return;
    }
    setDoneTitle(res.meeting_title ?? meeting?.title ?? "");
  }

  return (
    <div className="container-page py-14">
      <Card className="mx-auto max-w-md p-6 text-center">
        <CardBody>
          {loading ? (
            <p className="py-8 text-sm text-ink-3">{tx("সভার তথ্য লোড হচ্ছে…")}</p>
          ) : doneTitle !== null ? (
            <>
              <CheckCircle2 className="mx-auto h-14 w-14 text-success" aria-hidden />
              <h1 className="mt-4 font-display text-xl font-extrabold text-ink">
                {tx("উপস্থিতি নিশ্চিত হয়েছে")}
              </h1>
              <p className="mt-2 text-sm text-ink-2">{doneTitle}</p>
              <Link href="/meetings" className="btn-outline mt-6 min-h-11">
                {tx("সভা তালিকায় ফিরুন")}
              </Link>
            </>
          ) : !token || !meeting ? (
            <>
              <h1 className="font-display text-xl font-extrabold text-ink">
                {tx("চেক-ইন লিংক সঠিক নয়")}
              </h1>
              <p className="mt-2 text-sm text-ink-2">
                {tx("এই QR কোডের মেয়াদ শেষ হয়ে থাকতে পারে। সভার আয়োজকের সাহায্য নিন।")}
              </p>
              <Link href="/meetings" className="btn-outline mt-6 min-h-11">
                {tx("সভা তালিকায় ফিরুন")}
              </Link>
            </>
          ) : (
            <>
              <h1 className="font-display text-xl font-extrabold text-ink">{meeting.title}</h1>
              <p className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-ink-2">
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="h-4 w-4 shrink-0" aria-hidden />
                  {fmtDate(meeting.starts_at, lang)}
                </span>
                {meeting.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-4 w-4 shrink-0" aria-hidden />
                    {meeting.location}
                  </span>
                )}
              </p>
              {error && (
                <div className="mt-4">
                  <Callout tone="blood">{error}</Callout>
                </div>
              )}
              {signedIn ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={doCheckin}
                  className="btn-blood mt-6 min-h-12 w-full"
                >
                  {busy ? tx("চেক-ইন হচ্ছে…") : tx("আমি উপস্থিত — চেক ইন করুন")}
                </button>
              ) : (
                <>
                  <p className="mt-4 text-sm text-ink-2">
                    {tx("চেক-ইন করতে প্রথমে লগইন করুন।")}
                  </p>
                  <Link href="/login" className="btn-blood mt-4 min-h-12 w-full">
                    {tx("লগইন করুন")}
                  </Link>
                </>
              )}
            </>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
