import type { Metadata } from "next";
import BecomeDonorClient from "./BecomeDonorClient";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { absoluteUrl } from "@/lib/site-url";
import ToolView from "@/components/ToolView";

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
      <BecomeDonorClient />
    </>
  );
}
