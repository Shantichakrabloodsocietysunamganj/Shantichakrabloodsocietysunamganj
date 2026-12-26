import type { Metadata } from "next";
import RequestBloodClient from "./RequestBloodClient";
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
    title: lang === "en" ? "Emergency Blood Request" : "জরুরি রক্তের অনুরোধ (Emergency Blood Request)",
    description:
      "Submit an emergency blood request in Sunamganj and Sylhet Division through Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ). জরুরি রক্তের প্রয়োজনে রোগীর তথ্য দিয়ে অনুরোধ পাঠান।",
    alternates: { canonical: "/request-blood" },
    openGraph: {
      title: lang === "en" ? "Emergency Blood Request | Shantichakra Blood Society Sunamganj" : "জরুরি রক্তের অনুরোধ (Emergency Blood Request) | Shantichakra Blood Society Sunamganj",
      description:
        "Submit an emergency blood request in Sunamganj and Sylhet Division through Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ). জরুরি রক্তের প্রয়োজনে রোগীর তথ্য দিয়ে অনুরোধ পাঠান।",
      url: absoluteUrl("/request-blood"),
      type: "website",
    },
  };
}

export default async function RequestBloodPage() {
  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  return (
    <>
      <ToolView tool="request-blood" />
      <Breadcrumbs
        items={[
          { name: tx("হোম"), href: "/" },
          { name: tx("রক্তের অনুরোধ করুন"), href: "/request-blood" },
        ]}
      />
      <RequestBloodClient />
    </>
  );
}
