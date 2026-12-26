import type { Metadata } from "next";
import BloodSeekersClient from "./BloodSeekersClient";
import RequestsTabs from "@/components/RequestsTabs";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { absoluteUrl } from "@/lib/site-url";
import { filtersFromSearchParams, type SearchParamsRecord } from "@/lib/filterParams";
import ToolView from "@/components/ToolView";

export async function generateMetadata(): Promise<Metadata> {
  // স্ট্যাটিক metadata কুকি পড়তে পারে না — তাই ইংরেজি বেছে নিলেও
  // ব্রাউজার ট্যাব/বুকমার্ক/সার্চে বাংলা শিরোনামই থেকে যেত।
  const lang = await getLang();
  return {
    title: lang === "en" ? "Blood Request Listings" : "রক্তের অনুরোধ তালিকা",
    description: lang === "en"
      ? "Browse blood-request records listed by Shantichakra Blood Society Sunamganj. Details and status may be outdated; a donor response is not guaranteed."
      : "শান্তিচক্র ব্লাড সোসাইটির তালিকাভুক্ত রক্তের অনুরোধের রেকর্ড দেখুন। তথ্য বা স্ট্যাটাস পুরোনো হতে পারে; দাতার সাড়া নিশ্চিত নয়।",
    alternates: { canonical: "/blood-seekers" },
    openGraph: {
      title:
        lang === "en" ? "Blood Request Listings | Shantichakra Blood Society Sunamganj" : "রক্তের অনুরোধ তালিকা | Shantichakra Blood Society Sunamganj",
      description: lang === "en"
        ? "Listed request records; details and status may be outdated, and donor response is not guaranteed."
        : "তালিকাভুক্ত অনুরোধের রেকর্ড; তথ্য বা স্ট্যাটাস পুরোনো হতে পারে এবং দাতার সাড়া নিশ্চিত নয়।",
      url: absoluteUrl("/blood-seekers"),
      type: "website",
    },
  };
}

export default async function BloodSeekersPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsRecord>;
}) {
  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  const initialFilters = filtersFromSearchParams(await searchParams, { allowOpen: true });
  return (
    <>
      <ToolView tool="requests" />
      <Breadcrumbs
        items={[
          { name: tx("হোম"), href: "/" },
          { name: tx("রক্তপ্রার্থী তালিকা"), href: "/blood-seekers" },
        ]}
      />
      <div className="container-page pt-6">
        <RequestsTabs />
      </div>
      <BloodSeekersClient initialFilters={initialFilters} />
    </>
  );
}
