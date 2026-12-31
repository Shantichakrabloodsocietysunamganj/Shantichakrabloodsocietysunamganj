import type { Metadata } from "next";
import BecomeDonorClient from "./BecomeDonorClient";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { absoluteUrl } from "@/lib/site-url";
import ToolView from "@/components/ToolView";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export async function generateMetadata(): Promise<Metadata> {
  // স্ট্যাটিক metadata কুকি পড়তে পারে না — তাই ইংরেজি বেছে নিলেও
  // ব্রাউজার ট্যাব/বুকমার্ক/সার্চে বাংলা শিরোনামই থেকে যেত।
  const lang = await getLang();
  return {
    title: lang === "en" ? "Become a Blood Donor" : "রক্তদাতা নিবন্ধন (Become a Blood Donor)",
    description:
      "Register as a volunteer blood donor with Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ). স্বেচ্ছায় রক্তদাতা হিসেবে নিবন্ধন করে আমাদের জীবনরক্ষাকারী নেটওয়ার্কে যুক্ত হন।",
    alternates: { canonical: "/become-donor" },
    openGraph: {
      title: lang === "en" ? "Become a Blood Donor | Shantichakra Blood Society Sunamganj" : "রক্তদাতা নিবন্ধন (Become a Blood Donor) | Shantichakra Blood Society Sunamganj",
      description:
        "Register as a volunteer blood donor with Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ). স্বেচ্ছায় রক্তদাতা হিসেবে নিবন্ধন করে আমাদের জীবনরক্ষাকারী নেটওয়ার্কে যুক্ত হন।",
      url: absoluteUrl("/become-donor"),
      type: "website",
    },
  };
}

export default async function BecomeDonorPage() {
  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  return (
    <>
      <ToolView tool="become-donor" />
      <Breadcrumbs
        items={[
          { name: tx("হোম"), href: "/" },
          { name: tx("রক্তদাতা নিবন্ধন"), href: "/become-donor" },
        ]}
      />
      {/* নিবন্ধনের আগে এক নজরে যোগ্যতা — ভুল ফর্ম জমার আগে সাহায্য */}
      <div className="container-page mt-4">
        <Link
          href="/eligibility"
          className="flex min-h-11 items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3 text-sm font-semibold text-ink shadow-xs hover:border-brand"
        >
          <span>{tx("আগে যাচাই করুন: আমি কি এখন রক্ত দিতে পারব?")}</span>
          <ArrowRight className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
        </Link>
      </div>
      <BecomeDonorClient />
    </>
  );
}
