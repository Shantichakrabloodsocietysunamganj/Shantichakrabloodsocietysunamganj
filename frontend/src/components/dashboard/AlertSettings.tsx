"use client";

// শুধু অ্যাডমিন: Telegram-এর দলীয় বার্তায় কোন অতিরিক্ত তথ্য যাবে।
// সব বন্ধ থাকে ডিফল্টে। রোগের তথ্য কখনো যায় না।
// অনুমতির আসল সীমা ডেটাবেসে (get_alert_settings, set_alert_settings, is_admin)।

import { useEffect, useMemo, useState } from "react";
import { StatusLine } from "@/components/ui/StatusLine";
import { Card } from "@/components/ui/Card";
import { isAdminRole } from "@/lib/roles";
import { useTr } from "@/lib/useLang";
import { getBrowserClient } from "@/lib/supabase/lazy";

type Settings = {
  show_units: boolean;
  show_hospital: boolean;
  show_contact_name: boolean;
  show_contact_phone: boolean;
};

const OFF: Settings = {
  show_units: false,
  show_hospital: false,
  show_contact_name: false,
  show_contact_phone: false,
};

const OPTIONS: { key: keyof Settings; label: string }[] = [
  { key: "show_units", label: "ইউনিট সংখ্যা" },
  { key: "show_hospital", label: "হাসপাতাল" },
  { key: "show_contact_name", label: "যোগাযোগকারীর নাম" },
  { key: "show_contact_phone", label: "যোগাযোগকারীর ফোন" },
];

export default function AlertSettings({ role }: { role: string | null }) {
  const { t } = useTr();
  const admin = isAdminRole(role);
  const [value, setValue] = useState<Settings | null>(null);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (!admin) return;
    let alive = true;
    void (async () => {
      const supabase = await getBrowserClient();
      const { data, error } = await supabase.rpc("get_alert_settings");
      if (!alive) return;
      const row = Array.isArray(data) ? data[0] : null;
      if (error || !row) setFailed(true);
      else setValue(row as Settings);
    })().catch(() => {
      if (alive) setFailed(true);
    });
    return () => {
      alive = false;
    };
  }, [admin]);

  if (!admin) return null;

  async function save(next: Settings) {
    setSaving(true);
    setStatus(null);
    const supabase = await getBrowserClient();
    const { error } = await supabase.rpc("set_alert_settings", {
      p_units: next.show_units,
      p_hospital: next.show_hospital,
      p_contact_name: next.show_contact_name,
      p_contact_phone: next.show_contact_phone,
    });
    setSaving(false);
    if (error) setStatus({ kind: "error", text: t("সেটিং সংরক্ষণ করা যায়নি।") });
    else {
      setValue(next);
      setStatus({ kind: "ok", text: t("সেটিং সংরক্ষণ হয়েছে।") });
    }
  }

  const current = value ?? OFF;
  const personalOn = current.show_contact_name || current.show_contact_phone;

  return (
    <section aria-labelledby="alert-settings" className="my-6 space-y-3">
      <h2 id="alert-settings" className="font-display text-lg font-bold text-ink">
        {t("বার্তায় কী দেখাবে (শুধু অ্যাডমিন)")}
      </h2>
      {failed && <StatusLine kind="error">{t("বার্তার সেটিং লোড করা যায়নি।")}</StatusLine>}
      {!failed && value === null && (
        <p role="status" className="text-sm text-ink-2">{t("লোড হচ্ছে…")}</p>
      )}
      {value && (
        <Card as="form"
          className="space-y-3 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            void save(current);
          }}
        >
          <p className="text-sm text-ink-2">
            {t("উপজেলা, রক্তের গ্রুপ, তারিখ আর লিংক সবসময় যায়। রোগের তথ্য কখনো যায় না।")}
          </p>
          {OPTIONS.map((o) => (
            <label key={o.key} className="flex min-h-[44px] items-center gap-3 text-sm text-ink">
              <input
                type="checkbox"
                className="h-5 w-5"
                checked={current[o.key]}
                disabled={saving}
                onChange={(e) => {
                  const next = { ...current, [o.key]: e.target.checked };
                  setValue(next);
                }}
              />
              {t(o.label)}
            </label>
          ))}
          {personalOn && (
            <StatusLine kind="error">
              {t("সতর্কতা: নাম বা ফোন চালু করলে Telegram গ্রুপের সবাই সেটা দেখবে। পাঠানো বার্তা ফেরানো যায় না।")}
            </StatusLine>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className="btn-primary min-h-[44px]" disabled={saving}>
              {t("সংরক্ষণ করুন")}
            </button>
            {status && <StatusLine kind={status.kind}>{status.text}</StatusLine>}
          </div>
        </Card>
      )}
    </section>
  );
}
