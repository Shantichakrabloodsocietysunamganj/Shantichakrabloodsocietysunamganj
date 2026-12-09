import Link from "next/link";
import { Droplet } from "lucide-react";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export default async function NotFound() {
  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  return (
    <div className="container-page relative flex min-h-[70vh] flex-col items-center justify-center overflow-hidden py-20 text-center">
      <div className="pointer-events-none absolute -top-20 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-brand-200 dark:bg-brand-950/40 blur-3xl" />
      <div className="relative">
        <p className="font-display text-[7rem] font-bold leading-none tracking-tighter">
          <span className="bg-gradient-to-br from-brand-600 to-blood-600 bg-clip-text text-transparent">
            {tx("৪০৪")}
          </span>
        </p>
        <div className="mx-auto -mt-2 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-800 text-white shadow-card">
          <Droplet className="h-7 w-7" strokeWidth={1.6} aria-hidden="true" />
        </div>
        <h1 className="mt-6 font-display text-2xl font-extrabold tracking-tight text-ink">
          {tx("পেজ পাওয়া যায়নি")}
        </h1>
        <p className="mx-auto mt-2 max-w-md text-ink-2">
          {tx("আপনি যে পেজটি খুঁজছেন সেটি এখানে নেই। হয়তো সরে গেছে বা আর নেই।")}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn-primary">
            {tx("হোমে ফিরুন")}
          </Link>
          <Link href="/services" className="btn-outline">
            {tx("সব সেবা")}
          </Link>
          <Link href="/match" className="btn-outline">
            {tx("দ্রুত সহায়তা")}
          </Link>
          <Link href="/donors" className="btn-outline">
            {tx("রক্তদাতা খুঁজুন")}
          </Link>
        </div>
      </div>
    </div>
  );
}
