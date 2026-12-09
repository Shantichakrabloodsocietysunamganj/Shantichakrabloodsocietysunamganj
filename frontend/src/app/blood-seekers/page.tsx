import type { Metadata } from "next";
import BloodSeekersClient from "./BloodSeekersClient";
import RequestsTabs from "@/components/RequestsTabs";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { absoluteUrl } from "@/lib/site-url";

export async function generateMetadata(): Promise<Metadata> {
  // স্ট্যাটিক metadata কুকি পড়তে পারে না — তাই ইংরেজি বেছে নিলেও
  // ব্রাউজার ট্যাব/বুকমার্ক/সার্চে বাংলা শিরোনামই থেকে যেত।
  const lang = await getLang();
  return {
    title: lang === "en" ? "Live Blood Seekers" : "রক্তপ্রার্থী তালিকা (Live Blood Seekers)",
    description:
      "Live emergency blood requests and blood seekers in Sunamganj and Sylhet Division via Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ). সুনামগঞ্জ ও সিলেট বিভাগে যারা রক্ত খুঁজছেন তাঁদের লাইভ তালিকা।",
    alternates: { canonical: "/blood-seekers" },
    openGraph: {
      title:
        lang === "en" ? "Live Blood Seekers | Shantichakra Blood Society Sunamganj" : "রক্তপ্রার্থী তালিকা (Live Blood Seekers) | Shantichakra Blood Society Sunamganj",
      description:
        "Live emergency blood requests and blood seekers in Sunamganj and Sylhet Division via Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ). সুনামগঞ্জ ও সিলেট বিভাগে যারা রক্ত খুঁজছেন তাঁদের লাইভ তালিকা।",
      url: absoluteUrl("/blood-seekers"),
      type: "website",
    },
  };
}

export default async function BloodSeekersPage() {
  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  return (
    <>
      <Breadcrumbs
        items={[
          { name: tx("হোম"), href: "/" },
          { name: tx("রক্তপ্রার্থী তালিকা"), href: "/blood-seekers" },
        ]}
      />
      <div className="container-page pt-6">
        <RequestsTabs />
      </div>
      <BloodSeekersClient />
    </>
  );
}
