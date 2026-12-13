"use client";

import { useState, useCallback, useEffect } from "react";
import Link from "next/link";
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

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setText(reader.result as string);
    reader.readAsText(file);
  };

  const doImport = async () => {
    setImporting(true);
    setResults(null);
    const lines = text.trim().split("\n");
    const header = lines[0]
      .toLowerCase()
      .trim()
      .split(",")
      .map((s) => s.trim());
    const nameIdx = header.findIndex(
      (h) => h.includes("name") || h.includes("নাম"),
    );
    const phoneIdx = header.findIndex(
      (h) => h.includes("phone") || h.includes("ফোন"),
    );
    const groupIdx = header.findIndex(
      (h) => h.includes("group") || h.includes("গ্রুপ"),
    );
    const districtIdx = header.findIndex(
      (h) => h.includes("district") || h.includes("জেলা"),
    );
    const upazilaIdx = header.findIndex(
      (h) => h.includes("upazila") || h.includes("উপজেলা"),
    );

    // আগে হেডার ভুল থাকলে প্রতিটি সারি শুধু "missing required field" বলত —
    // কোন কলাম দরকার, কোনটা পাওয়া গেল, কিছুই বলা হতো না।
    const missing = [
      nameIdx < 0 ? L("নাম (name)", "name") : null,
      phoneIdx < 0 ? L("ফোন (phone)", "phone") : null,
      groupIdx < 0 ? L("রক্তের গ্রুপ (blood group)", "blood group") : null,
    ].filter(Boolean);
    if (missing.length === 3) {
      setResults({
        ok: 0,
        fail: 0,
        errors: [
          L(
            "প্রথম লাইনে কলামের নাম পাওয়া যায়নি। অন্তত name, phone, group — এই তিনটে কলাম থাকতে হবে।",
            "No column names found on the first line. It needs at least name, phone and group.",
          ),
        ],
      });
      setImporting(false);
      return;
    }

    let ok = 0,
      fail = 0;
    const errors: string[] = [];

    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i]
        .split(",")
        .map((s) => s.trim().replace(/^"|"$/g, ""));
      const row = {
        full_name: nameIdx >= 0 ? cols[nameIdx] : cols[0],
        phone: phoneIdx >= 0 ? cols[phoneIdx] : cols[1],
        blood_group: groupIdx >= 0 ? cols[groupIdx] : cols[2],
        district: districtIdx >= 0 ? cols[districtIdx] : "সুনামগঞ্জ",
        upazila: upazilaIdx >= 0 ? cols[upazilaIdx] : (cols[3] ?? ""),
      };
      const blank = [
        !row.full_name ? L("নাম", "name") : null,
        !row.phone ? L("ফোন", "phone") : null,
        !row.blood_group ? L("রক্তের গ্রুপ", "blood group") : null,
      ].filter(Boolean);
      if (blank.length) {
        fail++;
        errors.push(
          L(
            `লাইন ${i + 1}: ${blank.join(", ")} খালি আছে`,
            `Line ${i + 1}: ${blank.join(", ")} is empty`,
          ),
        );
        continue;
      }
      const { error } = await supabase.from("donors").insert(row);
      if (error) {
        fail++;
        // কাঁচা Postgres কোড (23505…) ব্যবহারকারীকে কিছু বলে না — বাদ
        errors.push(L(`লাইন ${i + 1}: ${dbErrorMessage(error, "bn")}`, `Line ${i + 1}: ${dbErrorMessage(error, "en")}`));
      } else {
        ok++;
      }
    }
    logActivity(`CSV import করেছেন — ${ok} জন দাতা`);
    setResults({ ok, fail, errors });
    setImporting(false);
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
          onChange={onFile}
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
          onChange={(e) => setText(e.target.value)}
        />
        <button
          onClick={doImport}
          disabled={!text.trim() || importing}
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
