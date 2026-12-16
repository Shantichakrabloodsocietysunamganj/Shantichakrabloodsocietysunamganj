"use client";

import { useState, useMemo, useEffect } from "react";
import { reviewDonors } from "@/lib/donorImport";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { roleHas } from "@/lib/roles";
import { logActivity } from "@/lib/activity";
import { useTr } from "@/lib/useLang";
import { dbErrorMessage } from "@/lib/dbError";
import AdminGate from "@/components/admin/AdminGate";

export default function AdminImportPage() {
  const { t: tx, lang } = useTr();
  const supabase = createClient();
  const router = useRouter();
  // tr() অভিধানে না থাকা বাংলা লেখা ইংরেজি মোডেও বাংলাই ফেরত দেয়,
  // তাই এখানে দুটো ভাষা সরাসরি লেখা হয়।
  const L = (bn: string, en: string) => (lang === "en" ? en : bn);

  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [text, setText] = useState("");
  const [results, setResults] = useState<{
    ok: number;
    fail: number;
    errors: string[];
  } | null>(null);
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }
      const { data: prof } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();
      if (!roleHas(prof?.role, "donors.manage")) {
        setReady(true);
        return;
      }
      setAuthed(true);
      setReady(true);
    })();
  }, [supabase, router]);

  const confirm = useConfirm();
  const review = useMemo(() => reviewDonors(text, lang === "en"), [text, lang]);
  function edit(value: string) {
    setResults(null);
    setText(value);
  }
  const doImport = async () => {
    const { rows, errors } = review;
    if (importing || errors.length || !rows.length) return;
    setImporting(true);
    setResults(null);
    try {
      if (!await confirm({
        title: L(`${rows.length} জন দাতা ইমপোর্ট করবেন?`, `Import ${rows.length} donors?`),
        description: L("সম্মতি ও প্রাপ্যতা নিশ্চিত না হওয়া পর্যন্ত নতুন রেকর্ড ব্যক্তিগত ও অনুপলব্ধ থাকবে।", "New records start private and unavailable pending review."),
        confirmLabel: tx("ইমপোর্ট করুন"),
      })) return;
      const { error } = await supabase.from("donors").insert(rows);
      if (error) {
        setResults({ ok: 0, fail: rows.length, errors: [error.code === "23505"
          ? L("বিদ্যমান রেকর্ডের সঙ্গে মিলেছে। তালিকা যাচাই করুন।", "Duplicate record. Review existing donors.")
          : dbErrorMessage(error, lang)] });
        return;
      }
      setText("");
      setResults({ ok: rows.length, fail: 0, errors: [] });
      logActivity(`CSV import করেছেন — ${rows.length} জন দাতা`);
    } finally {
      setImporting(false);
    }
  };

  if (!ready)
    return (
      <div className="py-16 text-center text-ink-3">{tx("লোড হচ্ছে…")}</div>
    );
  if (!authed)
    return (
      <AdminGate />
    );

  return (
    <div className="space-y-5">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
          {tx("CSV Import — দাতা")}
        </h1>
      </header>

      <div className="card p-6">
        <h2 className="mb-2 font-semibold text-ink">
          {tx("CSV ফাইল আপলোড করুন")}
        </h2>
        <p className="mb-4 text-sm text-ink-2">
          {tx("কলাম:")}{" "}
          <code className="rounded bg-surface-2 px-1.5 py-0.5">
            full_name, phone, blood_group, district, upazila
          </code>
          <br />
          {tx(
            "প্রথম লাইনে header থাকতে হবে। রক্তের গ্রুপ: A+, B+, O+ ইত্যাদি।",
          )}
        </p>
        <input
          type="file"
          accept=".csv,text/csv"
          disabled={importing}
          onChange={async e => {
            const file = e.target.files?.[0];
            if (!file) return;
            e.target.value = "";
            setImporting(true);
            edit("");
            try { edit(await file.text()); }
            catch { setResults({ok:0, fail:1, errors:[L("ফাইল পড়া যায়নি", "Cannot read file")]}); }
            finally { setImporting(false); }
          }}
          className="input mb-4"
        />
        <p className="mb-3 text-xs text-ink-3">
          {tx("অথবা নিচে সরাসরি CSV পেস্ট করুন:")}
        </p>
        <textarea
          className="input min-h-32 mb-4 font-mono text-xs"
          placeholder={tx(
            "full_name,phone,blood_group,district,upazila&#10;রহিম,017xxxxxx,O+,সুনামগঞ্জ,ছাতক",
          )}
          value={text}
          disabled={importing}
          onChange={(e) => edit(e.target.value)}
        />
        {text.trim() && <section className="mb-4 rounded-xl border border-line p-4">
          <h3 className="font-bold">{L("ফাইলের প্রাথমিক যাচাই", "File review")} · {review.rows.length} {L("সঠিক সারি", "valid rows")}</h3>
          <p className="text-sm text-ink-2">{L("একই ফাইলের পুনরাবৃত্ত নম্বর পরীক্ষা করা হয়েছে। সব ভুল ঠিক করে তারপর জমা দিন।", "Repeated numbers checked within this file. Fix all errors before submitting.")}</p>
          <ul role="status" className="max-h-40 overflow-auto text-sm text-blood">
            {review.errors.map(msg => <li key={msg}>{msg}</li>)}
          </ul>
          {review.rows.slice(0,5).map(row => <p key={row.phone} className="mt-2 break-words text-sm">{row.full_name} · {row.blood_group} · •••{row.phone.slice(-4)} · {row.district} {row.upazila}</p>)}
        </section>}
        <button
          onClick={doImport}
          disabled={!review.rows.length || !!review.errors.length || importing}
          className="btn-primary"
        >
          {importing ? tx("ইমপোর্ট হচ্ছে…") : tx("ইমপোর্ট করুন")}
        </button>
      </div>

      {results && (
        <div className="mt-6 card p-6">
          <h3 className="font-bold text-ink">{tx("ফলাফল")}</h3>
          <div className="mt-3 flex gap-4">
            <span className="rounded-lg bg-success-50 dark:bg-success-950 px-4 py-2 text-sm font-bold text-success dark:text-success-300">
              {tx("✓ সফল:")} {results.ok}
            </span>
            {results.fail > 0 && (
              <span className="rounded-lg bg-blood-50 dark:bg-blood-950 px-4 py-2 text-sm font-bold text-blood dark:text-blood-300">
                {tx("✕ ব্যর্থ:")} {results.fail}
              </span>
            )}
          </div>
          {results.errors.length > 0 && (
            <div className="mt-4 max-h-40 overflow-y-auto rounded-lg bg-surface-2 p-3 text-xs text-blood">
              {results.errors.map((e, i) => (
                <p key={i}>{e}</p>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
