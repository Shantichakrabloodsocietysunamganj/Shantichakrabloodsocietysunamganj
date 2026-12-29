"use client";

import { useCallback, useEffect, useState } from "react";
import { roleLabelBn, defaultPermissions } from "@/lib/roles";
import { useTr } from "@/lib/useLang";
import { Card } from "@/components/ui/Card";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import PermissionHistory from "./PermissionHistory";
import CampaignAccess from "./CampaignAccess";
import PhoneAccessPanel from "./PhoneAccessPanel";
import { getBrowserClient } from "@/lib/supabase/lazy";

type Member = {
  id: string;
  full_name: string | null;
  role: string | null;
  member_no: string | null;
  is_active: boolean;
};
type Grant = { user_id: string; has_grant: boolean; expires_at: string | null };
type Campaign = Grant & { role_access: boolean };
type Phone = {
  user_id: string;
  can_view_phone: boolean;
  grant_expires: string | null;
};
type Snapshot = {
  campaigns: Campaign[];
  phones: Phone[];
  reviewers: Grant[];
  failed: boolean;
};

function Overview({ members }: { members: Member[] }) {
  const { en, t } = useTr();
  const confirm = useConfirm();
  const [id, select] = useState("");
  const [search, searchFor] = useState("");
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [days, setDays] = useState(30);
  const [revision, refresh] = useState(0);
  const reload = useCallback(() => {
    setSnapshot(null);
    setError(false);
    refresh((n) => n + 1);
  }, []);
  useEffect(() => {
    let active = true;
    void (async () => {
      const db = await getBrowserClient();
      return Promise.all([
        db.rpc("list_campaigns_permissions"),
        db.rpc("get_staff_permissions"),
        db.rpc("list_donor_request_reviewers"),
      ]);
    })()
      .then(([c, p, r]) => {
        if (!active) return;
        setSnapshot({
          campaigns: c.error ? [] : (c.data ?? []),
          phones: p.error ? [] : (p.data ?? []),
          reviewers: r.error ? [] : (r.data ?? []),
          failed: Boolean(c.error || p.error || r.error),
        });
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [revision]);
  const options = members.filter((m) =>
    `${m.full_name ?? ""} ${m.member_no ?? ""}`
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );
  const m = options.find((item) => item.id === id);
  const campaign = snapshot?.campaigns.find((row) => row.user_id === id);
  const phone = snapshot?.phones.find((row) => row.user_id === id);
  const reviewer = snapshot?.reviewers.find((row) => row.user_id === id);
  const unknown = en
    ? "Not listed or unavailable"
    : "তালিকায় নেই বা তথ্য পাওয়া যায়নি";
  const none = en ? "No individual grant" : "ব্যক্তিগত অনুমতি নেই";
  function expiry(value: string | null) {
    if (!value) return en ? "No expiry listed" : "মেয়াদ উল্লেখ নেই";
    return new Date(value).toLocaleString(en ? "en-GB" : "bn-BD", {
      timeZone: "Asia/Dhaka",
      timeZoneName: "short",
    });
  }
  async function toggleReview() {
    if (!reviewer || !m?.is_active || busy) return;
    const grant = !reviewer.has_grant;
    const label = grant
      ? en
        ? `Assign for ${days} days`
        : `${days} দিনের জন্য মনোনীত করুন`
      : en
        ? "Revoke appointment"
        : "মনোনয়ন প্রত্যাহার করুন";
    if (
      !(await confirm({
        title: label,
        description: `${m.full_name ?? id} · ${en ? "Donor phone request reviewer" : "দাতার ফোন নম্বরের আবেদন পর্যালোচক"}`,
        confirmLabel: label,
        tone: grant ? "default" : "danger",
      }))
    )
      return;
    setBusy(true);
    try {
      const db = await getBrowserClient();
      const result = await db.rpc("set_donor_request_reviewer", {
        p_user_id: id,
        p_grant: grant,
        p_days: days,
      });
      if (result.error || result.data !== true) throw new Error();
      reload();
    } catch {
      setSnapshot(null);
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <input
          className="input min-w-0 flex-1 basis-44"
          aria-label={en ? "Find member" : "সদস্য খুঁজুন"}
          placeholder={en ? "Name or member number" : "নাম বা সদস্য নম্বর"}
          value={search}
          disabled={busy}
          onChange={(e) => {
            searchFor(e.target.value);
            select("");
          }}
        />
        <select
          className="input min-w-0 flex-1 basis-52"
          aria-label={en ? "Choose member" : "সদস্য বেছে নিন"}
          disabled={busy}
          value={id}
          onChange={(e) => select(e.target.value)}
        >
          <option value="">
            {en ? "Choose member" : "সদস্য বেছে নিন"} ({options.length})
          </option>
          {options.map((row) => (
            <option key={row.id} value={row.id}>
              {row.full_name} · {row.member_no || row.id.slice(-8)}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={busy}
          className="btn-outline"
          onClick={reload}
        >
          {en ? "Refresh" : "রিফ্রেশ"}
        </button>
      </div>
      {(error || snapshot?.failed) && (
        <p role="alert" className="text-blood">
          {en
            ? "Some permissions could not be confirmed. Refresh to check."
            : "সব অনুমতি নিশ্চিত করা যায়নি। রিফ্রেশ করে দেখুন।"}
        </p>
      )}
      {!snapshot && !error && <p role="status">{t("লোড হচ্ছে…")}</p>}
      {m && (
        <div className="space-y-3">
          <strong>
            {m.full_name} · {t(roleLabelBn(m.role))} ·{" "}
            {m.is_active ? t("সক্রিয়") : t("নিষ্ক্রিয়")}
          </strong>
          <details>
            <summary className="cursor-pointer text-sm text-brand">
              {en ? "Default role permissions" : "রোলের মূল অনুমতি"}
            </summary>
            <p className="break-words text-sm">
              {defaultPermissions(m.role ?? "").join(" · ") || "—"}
            </p>
          </details>
          {snapshot && m.is_active && (
            <div className="grid gap-3 md:grid-cols-3">
              <section className="rounded-xl bg-surface-2 p-3 text-sm">
                <h3 className="font-bold">{en ? "Campaigns" : "ক্যাম্পেইন"}</h3>
                {campaign?.role_access && (
                  <p>{en ? "Included in role" : "রোলে অন্তর্ভুক্ত"}</p>
                )}
                <p>
                  {!campaign
                    ? unknown
                    : campaign.has_grant
                      ? expiry(campaign.expires_at)
                      : none}
                </p>
              </section>
              <section className="rounded-xl bg-surface-2 p-3 text-sm">
                <h3 className="font-bold">
                  {en ? "Donor phone access" : "দাতার নম্বর দেখা"}
                </h3>
                <p>
                  {!phone
                    ? unknown
                    : phone.can_view_phone
                      ? en
                        ? "Allowed"
                        : "অনুমোদিত"
                      : en
                        ? "Not allowed"
                        : "অনুমোদিত নয়"}
                </p>
                {phone?.grant_expires && (
                  <p>
                    {en ? "Grant expiry: " : "ব্যক্তিগত মেয়াদ: "}
                    {expiry(phone.grant_expires)}
                  </p>
                )}
              </section>
              <section className="rounded-xl bg-surface-2 p-3 text-sm">
                <h3 className="font-bold">
                  {en ? "Phone request reviewer" : "নম্বরের আবেদন পর্যালোচক"}
                </h3>
                <p>
                  {!reviewer
                    ? unknown
                    : reviewer.has_grant
                      ? expiry(reviewer.expires_at)
                      : none}
                </p>
                {reviewer && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {!reviewer.has_grant && (
                      <select
                        disabled={busy}
                        className="input"
                        aria-label={en ? "Duration" : "মেয়াদ"}
                        value={days}
                        onChange={(e) => setDays(Number(e.target.value))}
                      >
                        {[7, 30, 90, 180, 365].map((n) => (
                          <option key={n} value={n}>
                            {n} {en ? "days" : "দিন"}
                          </option>
                        ))}
                      </select>
                    )}
                    <button
                      type="button"
                      className="btn-outline min-h-11"
                      disabled={busy}
                      onClick={toggleReview}
                    >
                      {reviewer.has_grant
                        ? t("অনুমতি বাতিল")
                        : t("মনোনীত করুন")}
                    </button>
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function PermissionCenter({ members }: { members: Member[] }) {
  const { en } = useTr();
  const [view, change] = useState(0);
  return (
    <Card as="section" className="space-y-4 p-4">
      <h2 className="text-lg font-bold">
        {en ? "Permission center" : "কেন্দ্রীয় অনুমতি প্যানেল"}
      </h2>
      <div className="flex flex-wrap gap-2">
        {(en
          ? ["Member overview", "Campaign access", "Phone access", "Change history"]
          : ["সদস্যের অনুমতি", "ক্যাম্পেইন পরিচালনা", "ফোন নম্বর দেখা", "পরিবর্তনের ইতিহাস"]
        ).map((label, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={view === i}
            onClick={() => change(i)}
            className={`min-h-11 text-sm ${view === i ? "btn-primary" : "btn-outline"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {view === 0 ? (
        <Overview members={members} />
      ) : view === 1 ? (
        <CampaignAccess />
      ) : view === 2 ? (
        <PhoneAccessPanel />
      ) : <PermissionHistory />}
    </Card>
  );
}
