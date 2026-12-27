"use client";
import Link from "next/link";
import { useTr } from "@/lib/useLang";
import { Card } from "@/components/ui/Card";

export default function PublicDataError({ reset }: { reset: () => void; error?: Error & { digest?: string } }) {
  const { en } = useTr();
  return (
    <section className="container-page py-12" aria-labelledby="public-data-error-title">
      <Card className="mx-auto max-w-lg p-6">
        <h1 id="public-data-error-title" className="page-title">{en ? "This information is temporarily unavailable" : "এই তথ্য আপাতত দেখানো যাচ্ছে না"}</h1>
        <p role="alert" className="mt-3 text-ink-2">{en ? "We could not load this record. It has not been confirmed missing. Please try again." : "তথ্য লোড করা যায়নি। রেকর্ডটি নেই—এমন নিশ্চিত নয়। আবার চেষ্টা করুন।"}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" onClick={reset} className="btn-primary">{en ? "Try again" : "আবার চেষ্টা করুন"}</button>
          <Link className="btn-outline" href="/services">{en ? "Services" : "সেবাসমূহ"}</Link>
        </div>
      </Card>
    </section>
  );
}
