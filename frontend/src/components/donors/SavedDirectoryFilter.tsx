"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useTr } from "@/lib/useLang";
import { DIRECTORY_FILTER_KEY, directoryFilter, directoryFilterHref, readDirectoryFilter, type DirectoryFilter } from "@/lib/saved-directory-filter";

export default function SavedDirectoryFilter({ group, district, upazila }: DirectoryFilter) {
  const { en } = useTr();
  const [saved, setSaved] = useState<DirectoryFilter | null>(null);
  const [message, setMessage] = useState("");
  useEffect(() => { try { setSaved(readDirectoryFilter(window.localStorage)); } catch { /* Storage may be disabled by browser policy. */ } }, []);
  const current = directoryFilter({ group, district, upazila });
  function save() {
    try {
      localStorage.setItem(DIRECTORY_FILTER_KEY, JSON.stringify(current));
      setSaved(current);
      setMessage(en ? "Filter saved on this browser." : "এই ব্রাউজারে ফিল্টার সংরক্ষিত হয়েছে।");
    } catch { setMessage(en ? "Browser storage is unavailable. Nothing was saved." : "ব্রাউজারে সংরক্ষণ করা যাচ্ছে না। কিছু সংরক্ষিত হয়নি।"); }
  }
  function remove() {
    try {
      localStorage.removeItem(DIRECTORY_FILTER_KEY); setSaved(null);
      setMessage(en ? "Saved filter removed." : "সংরক্ষিত ফিল্টার মুছে ফেলা হয়েছে।");
    } catch { setMessage(en ? "Could not remove the saved filter." : "সংরক্ষিত ফিল্টার মোছা যায়নি।"); }
  }
  return <aside className="mt-4 rounded-xl border border-line p-4" aria-label={en ? "Saved directory filter" : "সংরক্ষিত দাতা ফিল্টার"}>
    <p className="text-sm text-ink-2">{en ? "Optional: save only blood group and area on this browser. No names, searches, phone numbers or donor records are saved." : "ঐচ্ছিক: শুধু রক্তের গ্রুপ ও এলাকা এই ব্রাউজারে রাখুন। নাম, সার্চ, ফোন নম্বর বা দাতার রেকর্ড সংরক্ষিত হয় না।"}</p>
    <div className="mt-3 flex flex-wrap gap-2">
      <button type="button" disabled={!Object.values(current).some(Boolean)} onClick={save} className="btn-outline">{en ? "Save category filter" : "ক্যাটাগরি ফিল্টার রাখুন"}</button>
      {saved && <><Link className="btn-outline" href={directoryFilterHref(saved)}>{en ? "Apply saved filter" : "সংরক্ষিত ফিল্টার ব্যবহার করুন"}</Link><button type="button" onClick={remove} className="btn-ghost">{en ? "Remove saved filter" : "সংরক্ষিত ফিল্টার মুছুন"}</button></>}
      <Link className="btn-ghost" href="/guide">{en ? "Donation guide" : "রক্তদানের গাইড"}</Link>
    </div>
    <p role="status" className="mt-2 text-sm">{message}</p>
  </aside>;
}
