import type { Metadata } from "next";
import SectionHeading from "@/components/ui/SectionHeading";
import EligibilityChecker from "@/components/EligibilityChecker";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { absoluteUrl } from "@/lib/site-url";

export async function generateMetadata(): Promise<Metadata> {
  // স্ট্যাটিক metadata কুকি পড়তে পারে না — তাই ইংরেজি বেছে নিলেও
  // ব্রাউজার ট্যাব/বুকমার্ক/সার্চে বাংলা শিরোনামই থেকে যেত।
  const lang = await getLang();
  return {
    title: lang === "en" ? "Eligibility" : "রক্তদানের যোগ্যতা (Eligibility)",
    description:
      "Check your blood donation eligibility with Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ). বয়স, ওজন ও স্বাস্থ্য সংক্রান্ত প্রশ্নের মাধ্যমে তাৎক্ষণিকভাবে রক্তদানের যোগ্যতা যাচাই করুন।",
    alternates: { canonical: "/eligibility" },
    openGraph: {
      title: lang === "en" ? "Eligibility | Shantichakra Blood Society Sunamganj" : "রক্তদানের যোগ্যতা (Eligibility) | Shantichakra Blood Society Sunamganj",
      description:
        "Check your blood donation eligibility with Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ). বয়স, ওজন ও স্বাস্থ্য সংক্রান্ত প্রশ্নের মাধ্যমে তাৎক্ষণিকভাবে রক্তদানের যোগ্যতা যাচাই করুন।",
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
      <SectionHeading
        as="h1"
        eyebrow={tx("যোগ্যতা যাচাই")}
        title={tx("আমি কি এখন রক্ত দিতে পারব?")}
        subtitle={tx("কয়েকটি সহজ প্রশ্নের উত্তর দিয়ে মুহূর্তেই জেনে নিন — কোনো তথ্য সেভ হয় না।")}
      />
      <div className="mt-10">
        <EligibilityChecker />
      </div>
    </div>
  );
}
