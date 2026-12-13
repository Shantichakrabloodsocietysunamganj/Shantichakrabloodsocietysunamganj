import type { Metadata } from "next";
import RosterClient from "./RosterClient";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { absoluteUrl } from "@/lib/site-url";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  return {
    title: lang === "en" ? "Campaign Donor List" : "ক্যাম্পেইনের দাতা-তালিকা",
    description:
      "ক্যাম্পেইনে যাঁরা রক্তদানে আগ্রহী বলে নাম দিয়েছেন — নাম, রক্তের গ্রুপ ও এলাকা। নম্বর আধা ঢাকা; অনুরোধ দিলে অনুমোদনের পর দেখা যায়।",
    alternates: { canonical: "/donors-roster" },
    openGraph: {
      title: lang === "en" ? "Campaign Donor List | Shantichakra Blood Society Sunamganj" : "ক্যাম্পেইনের দাতা-তালিকা | শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ",
      description: "ক্যাম্পেইনে তোলা দাতা-তালিকা — নাম, গ্রুপ ও এলাকা।",
      url: absoluteUrl("/donors-roster"),
      type: "website",
    },
  };
}

export default async function DonorsRosterPage({
  searchParams,
}: {
  searchParams: Promise<{ campaign?: string }>;
}) {
  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  const { campaign } = await searchParams;
  // কেবল সঠিক UUID হলে ফিল্টার — ভুল মান দিয়ে পৃষ্ঠা ভেঙে না যায়
  const campaignId =
    typeof campaign === "string" && /^[0-9a-f-]{36}$/i.test(campaign) ? campaign : null;

  return (
    <>
      <Breadcrumbs
        items={[
          { name: tx("হোম"), href: "/" },
          { name: tx("দাতা-তালিকা"), href: "/donors-roster" },
        ]}
      />
      <RosterClient campaignId={campaignId} />
    </>
  );
}
