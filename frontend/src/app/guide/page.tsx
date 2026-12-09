import type { Metadata } from "next";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import GuideClient from "./GuideClient";
import { absoluteUrl } from "@/lib/site-url";

export async function generateMetadata(): Promise<Metadata> {
  // স্ট্যাটিক metadata কুকি পড়তে পারে না — তাই ইংরেজি বেছে নিলেও
  // ব্রাউজার ট্যাব/বুকমার্ক/সার্চে বাংলা শিরোনামই থেকে যেত।
  const lang = await getLang();
  return {
    title: lang === "en" ? "Donation Guide" : "রক্তদান গাইড — আগে, দিনে ও পরে (Donation Guide)",
    description:
      "Before, during and after blood donation guide from Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ): food, checklist and next eligible date.",
    alternates: { canonical: "/guide" },
    openGraph: {
      title: lang === "en" ? "Donation Guide | Shantichakra Blood Society Sunamganj" : "রক্তদান গাইড | Shantichakra Blood Society Sunamganj",
      description:
        "What to eat, what to avoid, a printable checklist and your next eligible donation date.",
      url: absoluteUrl("/guide"),
      type: "website",
    },
  };
}

export default async function GuidePage() {
  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  return (
    <>
      <Breadcrumbs
        items={[
          { name: tx("হোম"), href: "/" },
          { name: tx("সেবা"), href: "/services" },
          { name: tx("রক্তদান গাইড"), href: "/guide" },
        ]}
      />
      <GuideClient />
    </>
  );
}
