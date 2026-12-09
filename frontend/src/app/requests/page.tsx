import type { Metadata } from "next";
import RequestsClient from "./RequestsClient";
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
    title: lang === "en" ? "Urgent Blood Requests" : "জরুরি অনুরোধ তালিকা (Urgent Blood Requests)",
    description:
      "View urgent blood requests across Sunamganj and Sylhet Division at Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ). রক্তের জরুরি অনুরোধসমূহ দেখুন এবং এগিয়ে আসুন।",
    alternates: { canonical: "/requests" },
    openGraph: {
      title:
        lang === "en" ? "Urgent Blood Requests | Shantichakra Blood Society Sunamganj" : "জরুরি অনুরোধ তালিকা (Urgent Blood Requests) | Shantichakra Blood Society Sunamganj",
      description:
        "View urgent blood requests across Sunamganj and Sylhet Division at Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ). রক্তের জরুরি অনুরোধসমূহ দেখুন এবং এগিয়ে আসুন।",
      url: absoluteUrl("/requests"),
      type: "website",
    },
  };
}

export default async function RequestsPage() {
  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  return (
    <>
      <Breadcrumbs
        items={[
          { name: tx("হোম"), href: "/" },
          { name: tx("জরুরি অনুরোধ তালিকা"), href: "/requests" },
        ]}
      />
      <div className="container-page pt-6">
        <RequestsTabs />
      </div>
      <RequestsClient />
    </>
  );
}
