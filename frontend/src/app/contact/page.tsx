import type { Metadata } from "next";
import ContactClient from "./ContactClient";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import LocalBusinessJsonLd from "@/components/seo/LocalBusinessJsonLd";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { absoluteUrl } from "@/lib/site-url";

export async function generateMetadata(): Promise<Metadata> {
  // স্ট্যাটিক metadata কুকি পড়তে পারে না — তাই ইংরেজি বেছে নিলেও
  // ব্রাউজার ট্যাব/বুকমার্ক/সার্চে বাংলা শিরোনামই থেকে যেত।
  const lang = await getLang();
  return {
    title: lang === "en" ? "Contact" : "যোগাযোগ (Contact)",
    description:
      "Contact Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ). রক্তদান সংক্রান্ত যেকোনো জিজ্ঞাসা বা সহযোগিতার জন্য আমাদের সাথে যোগাযোগ করুন।",
    alternates: { canonical: "/contact" },
    openGraph: {
      title: lang === "en" ? "Contact | Shantichakra Blood Society Sunamganj" : "যোগাযোগ (Contact) | Shantichakra Blood Society Sunamganj",
      description:
        "Contact Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ). রক্তদান সংক্রান্ত যেকোনো জিজ্ঞাসা বা সহযোগিতার জন্য আমাদের সাথে যোগাযোগ করুন।",
      url: absoluteUrl("/contact"),
      type: "website",
    },
  };
}

export default async function ContactPage() {
  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  return (
    <>
      <Breadcrumbs
        items={[
          { name: tx("হোম"), href: "/" },
          { name: tx("যোগাযোগ"), href: "/contact" },
        ]}
      />
      <LocalBusinessJsonLd />
      <ContactClient />
    </>
  );
}
