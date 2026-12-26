import type { Metadata } from "next";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import CompatibilityClient from "./CompatibilityClient";
import NextStepLinks from "@/components/tools/NextStepLinks";
import { absoluteUrl } from "@/lib/site-url";

export async function generateMetadata(): Promise<Metadata> {
  // স্ট্যাটিক metadata কুকি পড়তে পারে না — তাই ইংরেজি বেছে নিলেও
  // ব্রাউজার ট্যাব/বুকমার্ক/সার্চে বাংলা শিরোনামই থেকে যেত।
  const lang = await getLang();
  return {
    title: lang === "en" ? "Blood Compatibility" : "রক্ত সামঞ্জস্যতা — কাকে দিতে পারি? (Blood Compatibility)",
    description:
      "Interactive ABO/Rh compatibility checker by Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ). See who you can donate to or receive from, then find matching donors in Sunamganj and Sylhet.",
    alternates: { canonical: "/compatibility" },
    openGraph: {
      title: lang === "en" ? "Blood Compatibility | Shantichakra Blood Society Sunamganj" : "রক্ত সামঞ্জস্যতা | Shantichakra Blood Society Sunamganj",
      description:
        "Check which blood groups match, then jump straight to matching donors in Sunamganj and Sylhet.",
      url: absoluteUrl("/compatibility"),
      type: "website",
    },
  };
}

export default async function CompatibilityPage() {
  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  return (
    <>
      <Breadcrumbs
        items={[
          { name: tx("হোম"), href: "/" },
          { name: tx("সেবা"), href: "/services" },
          { name: tx("রক্ত সামঞ্জস্যতা"), href: "/compatibility" },
        ]}
      />
      <CompatibilityClient />
      <NextStepLinks primary="request" />
    </>
  );
}
