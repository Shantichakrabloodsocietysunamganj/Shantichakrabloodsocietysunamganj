import type { Metadata } from "next";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import ServicesClient from "./ServicesClient";
import { absoluteUrl } from "@/lib/site-url";

export async function generateMetadata(): Promise<Metadata> {
  // স্ট্যাটিক metadata কুকি পড়তে পারে না — তাই ইংরেজি বেছে নিলেও
  // ব্রাউজার ট্যাব/বুকমার্ক/সার্চে বাংলা শিরোনামই থেকে যেত।
  const lang = await getLang();
  return {
    title: lang === "en" ? "Services" : "সেবাসমূহ — রক্তদান, জরুরি সাহায্য ও টুলস (Services)",
    description:
      "All public services of Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ): find donors, request blood, compatibility, request tracking, SOS sharing, donation guide and emergency numbers.",
    alternates: { canonical: "/services" },
    openGraph: {
      title: lang === "en" ? "Services | Shantichakra Blood Society Sunamganj" : "সেবাসমূহ | Shantichakra Blood Society Sunamganj",
      description:
        "Emergency blood, donor search, compatibility, request tracking, SOS messages and donation guidance — every service in one place.",
      url: absoluteUrl("/services"),
      type: "website",
    },
  };
}

export default async function ServicesPage() {
  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  return (
    <>
      <Breadcrumbs
        items={[
          { name: tx("হোম"), href: "/" },
          { name: tx("সেবা"), href: "/services" },
        ]}
      />
      <ServicesClient />
    </>
  );
}
