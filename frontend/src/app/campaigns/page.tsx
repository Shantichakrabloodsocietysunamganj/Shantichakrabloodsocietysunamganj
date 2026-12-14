import type { Metadata } from "next";
import CampaignsClient from "./CampaignsClient";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { absoluteUrl } from "@/lib/site-url";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  return {
    title: lang === "en" ? "Blood Donation Campaigns" : "ক্যাম্পেইন (Blood Donation Campaigns)",
    description:
      "শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জের রক্তদান ও রক্তের গ্রুপ নির্ণয় ক্যাম্পেইনের সময়সূচি — কোনটা এখন চলছে, কোথায়, কত দিন বাকি।",
    alternates: { canonical: "/campaigns" },
    openGraph: {
      title: lang === "en" ? "Campaigns | Shantichakra Blood Society Sunamganj" : "ক্যাম্পেইন | শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ",
      description:
        "শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জের রক্তদান ও রক্তের গ্রুপ নির্ণয় ক্যাম্পেইনের সময়সূচি।",
      url: absoluteUrl("/campaigns"),
      type: "website",
    },
  };
}

export default async function CampaignsPage() {
  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  return (
    <>
      <Breadcrumbs
        items={[
          { name: tx("হোম"), href: "/" },
          { name: tx("ক্যাম্পেইন"), href: "/campaigns" },
        ]}
      />
      <header className="border-b border-line bg-surface-2">
        <div className="container-page py-10">
          <span className="eyebrow">{tx("ক্যাম্পেইন")}</span>
          <h1 className="page-title mt-3">{tx("কখন কোথায় রক্তদান কর্মসূচি")}</h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-ink-2">
            {tx(
              "প্রতিটি ক্যাম্পেইনের শুরু ও শেষের সময় এখানেই থাকে। কোনোটি চলার সময় সাইটের উপরে আলাদা করে দেখানো হয়, যাতে কেউ হাতছাড়া না করেন।",
            )}
          </p>
        </div>
      </header>
      <CampaignsClient />
    </>
  );
}
