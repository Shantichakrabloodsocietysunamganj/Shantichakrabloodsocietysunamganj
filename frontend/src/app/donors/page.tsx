import type { Metadata } from "next";
import DonorsClient from "./DonorsClient";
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
    title: lang === "en" ? "Find Blood Donors" : "রক্তদাতা খুঁজুন (Find Blood Donors)",
    description:
      "Find volunteer blood donors in Sunamganj and Sylhet Division through Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ). রক্তের গ্রুপ ও এলাকা অনুযায়ী রক্তদাতাদের খুঁজুন।",
    alternates: { canonical: "/donors" },
    openGraph: {
      title: lang === "en" ? "Find Blood Donors | Shantichakra Blood Society Sunamganj" : "রক্তদাতা খুঁজুন (Find Blood Donors) | Shantichakra Blood Society Sunamganj",
      description:
        "Find volunteer blood donors in Sunamganj and Sylhet Division through Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ). রক্তের গ্রুপ ও এলাকা অনুযায়ী রক্তদাতাদের খুঁজুন।",
      url: absoluteUrl("/donors"),
      type: "website",
    },
  };
}

export default async function DonorsPage() {
  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  return (
    <>
      <ToolView tool="donors" />
      <Breadcrumbs
        items={[
          { name: tx("হোম"), href: "/" },
          { name: tx("রক্তদাতা খুঁজুন"), href: "/donors" },
        ]}
      />
      <DonorsClient />
    </>
  );
}
