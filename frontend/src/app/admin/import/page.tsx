"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import { ListSkeleton } from "@/components/ui/Skeleton";
import { importDuplicateRows } from "@/lib/import-database-review";
import { useSubmissionLock } from "@/lib/useSubmissionLock";
import { downloadImportReview } from "@/lib/import-review-report";
import { reviewDonors } from "@/lib/donorImport";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { Card, CardBody } from "@/components/ui/Card";
import { useRouter } from "next/navigation";
import { getBrowserClient } from "@/lib/supabase/lazy";
import { roleHas } from "@/lib/roles";
import { logActivity } from "@/lib/activity";
import { useTr } from "@/lib/useLang";
import { dbErrorMessage } from "@/lib/dbError";
import AdminGate from "@/components/admin/AdminGate";

export default function AdminImportPage() {
  const { t: tx, lang } = useTr();
  const submission = useSubmissionLock();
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
  const [checking, setChecking] = useState(false);
  const reviewLock = useSubmissionLock();
  const generation = useRef(0);
  const [checkedText, setCheckedText] = useState<string | null>(null);
  const [duplicateRows, setDuplicateRows] = useState<number[]>([]);
  const [reviewError, setReviewError] = useState("");

  useEffect(() => {
    (async () => {
      const supabase = await getBrowserClient();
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
  }, [router]);

  const confirm = useConfirm();
  const review = useMemo(() => reviewDonors(text, lang === "en"), [text, lang]);
  function edit(value: string) {
    generation.current++;
    setCheckedText(null);
    setDuplicateRows([]);
    setReviewError("");
    setResults(null);
    setText(value);
  }
  const checkDatabase = async () => {
    const supabase = await getBrowserClient();
    if (review.errors.length || !review.rows.length || review.rows.length > 500 || !reviewLock.acquire()) return;
    const attempt = generation.current;
    setChecking(true); setCheckedText(null); setReviewError(""); setDuplicateRows([]);
    try {
      const { data, error } = await supabase.rpc("review_donor_import_phones", { p_phones: review.rows.map(row => row.phone) });
      if (error) throw error;
      const duplicates = importDuplicateRows(data, review.rows.length);
      if (attempt !== generation.current) return;
      setDuplicateRows(duplicates); setCheckedText(text);
    } catch {
      if (attempt === generation.current) setReviewError(L("ডেটাবেস যাচাই করা যায়নি। অনুমতি, সংযোগ ও প্রয়োজনীয় migration যাচাই করুন। যাচাই ছাড়া ইমপোর্ট হবে না।", "Database review unavailable. Check permissions, connection and the required migration. Import is blocked without a successful review."));
    } finally { setChecking(false); reviewLock.release(); }
  };
  const doImport = async () => {
    const supabase = await getBrowserClient();
    const { rows, errors } = review;
    if (importing || checking || errors.length || !rows.length || rows.length > 500 || checkedText !== text || duplicateRows.length || !submission.acquire()) return;
    setImporting(true);
    setResults(null);
    try {
      if (!await confirm({
        title: L(`${rows.length} জন দাতা ইমপোর্ট করবেন?`, `Import ${rows.length} donors?`),
        description: L("সম্মতি ও প্রাপ্যতা নিশ্চিত না হওয়া পর্যন্ত নতুন রেকর্ড ব্যক্তিগত ও অনুপলব্ধ থাকবে।", "New records start private and unavailable pending review."),
        confirmLabel: tx("ইমপোর্ট করুন"),
      })) return;
      // Recheck after confirmation; a preview is not a uniqueness guarantee.
      const preflight = await supabase.rpc("review_donor_import_phones", { p_phones: rows.map(row => row.phone) });
      if (preflight.error) throw preflight.error;
      const conflicts = importDuplicateRows(preflight.data, rows.length);
      if (conflicts.length) {
        setDuplicateRows(conflicts);
        return;
      }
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
    } catch {
      setResults({ ok: 0, fail: rows.length, errors: [L("ফল নিশ্চিত করা যায়নি। আবার জমা দেওয়ার আগে বিদ্যমান তালিকা যাচাই করুন।", "The result could not be confirmed. Check existing records before submitting again.")] });
    } finally {
      submission.release();
      setImporting(false);
    }
  };

  if (!ready)
    return (
      <ListSkeleton />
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

      <Card>
      <CardBody className="p-6">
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
          disabled={importing || checking}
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
          disabled={importing || checking}
          onChange={(e) => edit(e.target.value)}
        />
        {text.trim() && <section className="mb-4 rounded-xl border border-line p-4">
          <h3 className="font-bold">{L("ফাইলের প্রাথমিক যাচাই", "File review")} · {review.rows.length} {L("সঠিক সারি", "valid rows")}</h3>
          <p className="text-sm text-ink-2">{L("একই ফাইলের পুনরাবৃত্ত নম্বর পরীক্ষা করা হয়েছে। সব ভুল ঠিক করে তারপর জমা দিন।", "Repeated numbers checked within this file. Fix all errors before submitting.")}</p>
          <ul role="status" className="max-h-40 overflow-auto text-sm text-blood">
            {review.errors.map(msg => <li key={msg}>{msg}</li>)}
          </ul>
          {!!review.errors.length && <button type="button" className="btn-outline mt-3" onClick={() => downloadImportReview(review.errors, review.rows.length)}>{L("ভুলের রিপোর্ট নামান (JSON)", "Download validation errors (JSON)")}</button>}
          {review.rows.slice(0,5).map(row => <p key={row.phone} className="mt-2 break-words text-sm">{row.full_name} · {row.blood_group} · •••{row.phone.slice(-4)} · {row.district} {row.upazila}</p>)}
        </section>}
        <section className="mb-4 rounded-xl border border-line p-4" aria-label={L("ডেটাবেসে পুনরাবৃত্তি যাচাই", "Database duplicate review")}>
          <p className="text-sm text-ink-2">{L("একবারে সর্বোচ্চ ৫০০ রেকর্ড। যাচাইয়ে শুধু জমা দেওয়া নম্বরের সঙ্গে বিদ্যমান সক্রিয় রেকর্ডের মিল দেখা হয়; কারও পরিচয় বা নম্বর ফেরত আসে না। এটি সম্পূর্ণ তালিকা যাচাই, লক বা একইসময়ের অন্য ইমপোর্ট আটকানোর নিশ্চয়তা নয়।", "Maximum 500 records per batch. Review checks submitted numbers against existing non-deleted records without returning identities or phone numbers. It is not a lock or a guarantee against concurrent imports.")}</p>
          <button type="button" className="btn-outline mt-3" onClick={checkDatabase} disabled={checking || importing || !!review.errors.length || !review.rows.length || review.rows.length > 500}>{checking ? L("যাচাই হচ্ছে…", "Checking…") : L("বিদ্যমান রেকর্ড যাচাই করুন", "Check existing records")}</button>
          {review.rows.length > 500 && <p role="alert">{L("ব্যাচ ছোট করুন: সর্বোচ্চ ৫০০ রেকর্ড।", "Split the batch: maximum 500 records.")}</p>}
          {reviewError && <p role="alert" className="mt-2 text-blood">{reviewError}</p>}
          {checkedText === text && <p role="status" className="mt-2 text-sm">{duplicateRows.length ? L(`ইমপোর্ট রেকর্ডে মিল পাওয়া গেছে: ${duplicateRows.join(", ")}। বিদ্যমান তালিকা যাচাই করে পুনরাবৃত্তি সরান।`, `Matching import record positions: ${duplicateRows.join(", ")}. Review existing records and remove duplicates.`) : L("এই যাচাইয়ে বিদ্যমান মিল পাওয়া যায়নি। জমা দেওয়ার আগে আবার যাচাই হবে।", "No existing matches found in this review. Checked again before submission.")}</p>}
        </section>
        <button
          onClick={doImport}
          disabled={!review.rows.length || review.rows.length > 500 || !!review.errors.length || importing || checking || checkedText !== text || !!duplicateRows.length}
          className="btn-primary"
        >
          {importing ? tx("ইমপোর্ট হচ্ছে…") : tx("ইমপোর্ট করুন")}
        </button>
      </CardBody>
      </Card>

      {results && (
        <Card className="mt-6">
        <CardBody className="p-6">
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
        </CardBody>
        </Card>
      )}
    </div>
  );
}
