import ContentReviewNotice from "@/components/ContentReviewNotice";
import type { Metadata } from "next";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import GuideClient from "./GuideClient";
import NextStepLinks from "@/components/tools/NextStepLinks";
import { absoluteUrl } from "@/lib/site-url";

export async function generateMetadata(): Promise<Metadata> {
  // স্ট্যাটিক metadata কুকি পড়তে পারে না — তাই ইংরেজি বেছে নিলেও
  // ব্রাউজার ট্যাব/বুকমার্ক/সার্চে বাংলা শিরোনামই থেকে যেত।
  const lang = await getLang();
  return {
    title: lang === "en" ? "Donation Guide" : "রক্তদান গাইড — আগে, দিনে ও পরে (Donation Guide)",
    description:
      "General information and a self-checklist about blood donation. This page is not medical advice or eligibility clearance; follow your blood service's screening and professional guidance.",
    alternates: { canonical: "/guide" },
    openGraph: {
      title: lang === "en" ? "Donation Guide | Shantichakra Blood Society Sunamganj" : "রক্তদান গাইড | Shantichakra Blood Society Sunamganj",
      description:
        "General information only. A blood service determines donor eligibility and the appropriate donation interval.",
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
      <NextStepLinks primary="donate" />
      <ContentReviewNotice page="guide" lang={lang} />
    </>
  );
}
