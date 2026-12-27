import ContentReviewNotice from "@/components/ContentReviewNotice";
import type { Metadata } from "next";
import Link from "next/link";
import Faq from "@/components/home/Faq";
import { Card, CardBody } from "@/components/ui/Card";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { absoluteUrl } from "@/lib/site-url";

export async function generateMetadata(): Promise<Metadata> {
  // স্ট্যাটিক metadata কুকি পড়তে পারে না — তাই ইংরেজি বেছে নিলেও
  // ব্রাউজার ট্যাব/বুকমার্ক/সার্চে বাংলা শিরোনামই থেকে যেত।
  const lang = await getLang();
  return {
    title: lang === "en" ? "FAQ" : "সাধারণ জিজ্ঞাসা (FAQ)",
    description:
      "Frequently asked questions about blood donation, donor registration, and emergency blood support at Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ).",
    alternates: { canonical: "/faq" },
    openGraph: {
      title: lang === "en" ? "FAQ | Shantichakra Blood Society Sunamganj" : "সাধারণ জিজ্ঞাসা (FAQ) | Shantichakra Blood Society Sunamganj",
      description:
        "Frequently asked questions about blood donation, donor registration, and emergency blood support at Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ).",
      url: absoluteUrl("/faq"),
      type: "website",
    },
  };
}

export default async function FaqPage() {
  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  return (
    <div className="container-page py-12">
      <Breadcrumbs
        items={[
          { name: tx("হোম"), href: "/" },
          { name: tx("সাধারণ জিজ্ঞাসা (FAQ)"), href: "/faq" },
        ]}
      />
      <ContentReviewNotice page="faq" lang={lang} />
      <div className="mx-auto max-w-2xl text-center">
        <span className="eyebrow">{tx("সচরাচর জিজ্ঞাসা")}</span>
        <h1 className="page-title mt-3">{tx("সাধারণ জিজ্ঞাসিত প্রশ্ন")}</h1>
        <p className="mx-auto mt-4 max-w-xl text-ink-2">
          {tx("রক্তদান সম্পর্কে আপনার সব প্রশ্নের উত্তর এক জায়গায়।")}
        </p>
      </div>
      <div className="mt-10">
        <Faq headingLevel="h2" />
      </div>
      <Card className="mx-auto mt-10 max-w-2xl">
        <CardBody className="text-center">
          <p className="font-semibold text-ink">{tx("আরও প্রশ্ন আছে?")}</p>
          <p className="mt-1 text-sm text-ink-2">{tx("আমাদের সাথে সরাসরি যোগাযোগ করুন।")}</p>
          <Link href="/contact" className="btn-primary mt-4">
            {tx("যোগাযোগ করুন")}
          </Link>
        </CardBody>
      </Card>
    </div>
  );
}
