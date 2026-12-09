import type { Metadata } from "next";
import VolunteerClient from "./VolunteerClient";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { absoluteUrl } from "@/lib/site-url";

export async function generateMetadata(): Promise<Metadata> {
  // স্ট্যাটিক metadata কুকি পড়তে পারে না — তাই ইংরেজি বেছে নিলেও
  // ব্রাউজার ট্যাব/বুকমার্ক/সার্চে বাংলা শিরোনামই থেকে যেত।
  const lang = await getLang();
  return {
    title: lang === "en" ? "Become a Volunteer" : "স্বেচ্ছাসেবী নিবন্ধন (Become a Volunteer)",
    description:
      "Join Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ) as a volunteer in Sunamganj and Sylhet Division. সুনামগঞ্জ ও সিলেট বিভাগে স্বেচ্ছাসেবী হিসেবে মানবিক কার্যক্রমে যুক্ত হন।",
    alternates: { canonical: "/volunteer" },
    openGraph: {
      title: lang === "en" ? "Become a Volunteer | Shantichakra Blood Society Sunamganj" : "স্বেচ্ছাসেবী নিবন্ধন (Become a Volunteer) | Shantichakra Blood Society Sunamganj",
      description:
        "Join Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ) as a volunteer in Sunamganj and Sylhet Division. সুনামগঞ্জ ও সিলেট বিভাগে স্বেচ্ছাসেবী হিসেবে মানবিক কার্যক্রমে যুক্ত হন।",
      url: absoluteUrl("/volunteer"),
      type: "website",
    },
  };
}

export default async function VolunteerPage() {
  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  return (
    <>
      <Breadcrumbs
        items={[
          { name: tx("হোম"), href: "/" },
          { name: tx("স্বেচ্ছাসেবী নিবন্ধন"), href: "/volunteer" },
        ]}
      />
      <VolunteerClient />
    </>
  );
}
