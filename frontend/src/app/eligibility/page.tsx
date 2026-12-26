import ContentReviewNotice from "@/components/ContentReviewNotice";
import type { Metadata } from "next";
import SectionHeading from "@/components/ui/SectionHeading";
import EligibilityChecker from "@/components/EligibilityChecker";
import NextStepLinks from "@/components/tools/NextStepLinks";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { absoluteUrl } from "@/lib/site-url";

export async function generateMetadata(): Promise<Metadata> {
  // স্ট্যাটিক metadata কুকি পড়তে পারে না — তাই ইংরেজি বেছে নিলেও
  // ব্রাউজার ট্যাব/বুকমার্ক/সার্চে বাংলা শিরোনামই থেকে যেত।
  const lang = await getLang();
  const description =
    lang === "en"
      ? "General blood-donation information only. This self-check is not medical advice or clinical clearance; a blood service or qualified health professional makes the final eligibility decision."
      : "রক্তদানের যোগ্যতা সম্পর্কে সাধারণ তথ্য। এই পরীক্ষা চিকিৎসা-পরামর্শ বা ছাড়পত্র নয়; চূড়ান্ত সিদ্ধান্ত নেবেন রক্তদান কেন্দ্র বা চিকিৎসক।";
  return {
    title: lang === "en" ? "Eligibility" : "রক্তদানের যোগ্যতা (Eligibility)",
    description,
    alternates: { canonical: "/eligibility" },
    openGraph: {
      title: lang === "en" ? "Eligibility | Shantichakra Blood Society Sunamganj" : "রক্তদানের যোগ্যতা (Eligibility) | Shantichakra Blood Society Sunamganj",
      description,
      url: absoluteUrl("/eligibility"),
      type: "website",
    },
  };
}

export default async function EligibilityPage() {
  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  return (
    <div className="container-page py-12">
      <Breadcrumbs
        items={[
          { name: tx("হোম"), href: "/" },
          { name: tx("যোগ্যতা যাচাই"), href: "/eligibility" },
        ]}
      />
      <ContentReviewNotice page="eligibility" lang={lang} />
      <SectionHeading
        as="h1"
        eyebrow={tx("যোগ্যতা যাচাই")}
        title={tx("আমি কি এখন রক্ত দিতে পারব?")}
        subtitle={tx("এই পরীক্ষা চিকিৎসা-পরামর্শ বা ছাড়পত্র নয়; চূড়ান্ত যোগ্যতা ঠিক করে রক্তদান কেন্দ্র।")}
      />
      <div className="mt-10">
        <EligibilityChecker />
      </div>
      <NextStepLinks primary="donate" />
    </div>
  );
}
