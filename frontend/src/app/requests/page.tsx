import type { Metadata } from "next";
import RequestsClient from "./RequestsClient";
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
    title: lang === "en" ? "Urgent Blood Requests" : "জরুরি অনুরোধ তালিকা (Urgent Blood Requests)",
    description: lang === "en"
      ? "View urgent blood-request records listed on this site; details and status may be outdated, and a response is not guaranteed."
      : "এই সাইটে তালিকাভুক্ত জরুরি রক্তের অনুরোধের রেকর্ড দেখুন; তথ্য বা স্ট্যাটাস পুরোনো হতে পারে এবং সাড়া নিশ্চিত নয়.",
    alternates: { canonical: "/requests" },
    openGraph: {
      title:
        lang === "en" ? "Urgent Blood Requests | Shantichakra Blood Society Sunamganj" : "জরুরি অনুরোধ তালিকা (Urgent Blood Requests) | Shantichakra Blood Society Sunamganj",
      description: lang === "en"
        ? "View urgent blood-request records listed on this site; details and status may be outdated, and a response is not guaranteed."
        : "এই সাইটে তালিকাভুক্ত জরুরি রক্তের অনুরোধের রেকর্ড দেখুন; তথ্য বা স্ট্যাটাস পুরোনো হতে পারে এবং সাড়া নিশ্চিত নয়।",
      url: absoluteUrl("/requests"),
      type: "website",
    },
  };
}

export default async function RequestsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsRecord>;
}) {
  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  const initialFilters = filtersFromSearchParams(await searchParams);
  return (
    <>
      <ToolView tool="requests" />
      <Breadcrumbs
        items={[
          { name: tx("হোম"), href: "/" },
          { name: tx("জরুরি অনুরোধ তালিকা"), href: "/requests" },
        ]}
      />
      <div className="container-page pt-6">
        <RequestsTabs />
      </div>
      <RequestsClient initialFilters={initialFilters} />
    </>
  );
}
