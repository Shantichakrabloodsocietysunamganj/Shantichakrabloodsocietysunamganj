import type { Metadata } from "next";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import MatchClient from "./MatchClient";
import { absoluteUrl } from "@/lib/site-url";

export async function generateMetadata(): Promise<Metadata> {
  // স্ট্যাটিক metadata কুকি পড়তে পারে না — তাই ইংরেজি বেছে নিলেও
  // ব্রাউজার ট্যাব/বুকমার্ক/সার্চে বাংলা শিরোনামই থেকে যেত।
  const lang = await getLang();
  return {
    title: lang === "en" ? "Quick Help" : "দ্রুত সহায়তা উইজার্ড (Quick Help)",
    description:
      "Answer three questions and Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ) will take you to the right blood service.",
    alternates: { canonical: "/match" },
    openGraph: {
      title: lang === "en" ? "Quick Help | Shantichakra Blood Society Sunamganj" : "দ্রুত সহায়তা উইজার্ড | Shantichakra Blood Society Sunamganj",
      description: "Need blood, want to donate, volunteer or find emergency numbers — start here.",
      url: absoluteUrl("/match"),
      type: "website",
    },
  };
}

export default async function MatchPage() {
  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  return (
    <>
      <Breadcrumbs
        items={[
          { name: tx("হোম"), href: "/" },
          { name: tx("সেবা"), href: "/services" },
          { name: tx("দ্রুত সহায়তা"), href: "/match" },
        ]}
      />
      <MatchClient />
    </>
  );
}
