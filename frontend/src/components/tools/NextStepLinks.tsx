"use client";

import Link from "next/link";
import { HeartHandshake, Phone, Siren } from "lucide-react";
import { useTr } from "@/lib/useLang";
import { Card } from "@/components/ui/Card";

/**
 * সহায়ক টুলের শেষে "এখন কী করব" — গাইড/যোগ্যতা/সামঞ্জস্যতা পাতা
 * যেন আলাদা দ্বীপ না থাকে। কোনটা প্রধান, সেটা পাতা ঠিক করে দেয়।
 */
export default function NextStepLinks({
  primary,
}: {
  primary: "donate" | "request";
}) {
  const { t: tx } = useTr();
  return (
    <section aria-labelledby="next-step-title" className="container-page mt-10 max-w-3xl">
      <Card className="p-5">
        <h2 id="next-step-title" className="font-display text-lg font-bold text-ink">
          {tx("পরের ধাপ")}
        </h2>
        <p className="mt-1 text-sm leading-6 text-ink-2">
          {tx("তথ্য পড়া শেষ? এখন যা দরকার সেটাই করুন।")}
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <Link
            href="/request-blood"
            className={primary === "request" ? "btn-primary min-h-11" : "btn-outline min-h-11"}
          >
            <Siren className="h-4 w-4" aria-hidden="true" />
            {tx("রক্তের অনুরোধ করুন")}
          </Link>
          <Link
            href="/become-donor"
            className={primary === "donate" ? "btn-primary min-h-11" : "btn-outline min-h-11"}
          >
            <HeartHandshake className="h-4 w-4" aria-hidden="true" />
            {tx("রক্তদাতা হোন")}
          </Link>
          <Link href="/emergency" className="btn-ghost min-h-11">
            <Phone className="h-4 w-4" aria-hidden="true" />
            {tx("জরুরি নম্বর")}
          </Link>
        </div>
      </Card>
    </section>
  );
}
