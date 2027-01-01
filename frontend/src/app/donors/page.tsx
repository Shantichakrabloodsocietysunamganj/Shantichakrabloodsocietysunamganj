import type { Metadata } from "next";
import DonorsClient, { type DonorDirectoryInitial } from "./DonorsClient";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { absoluteUrl } from "@/lib/site-url";
import ToolView from "@/components/ToolView";
import { looksLikeRequestId } from "@/lib/sos";
import type { SearchParamsRecord } from "@/lib/filterParams";

export async function generateMetadata(): Promise<Metadata> {
  // স্ট্যাটিক metadata কুকি পড়তে পারে না — তাই ইংরেজি বেছে নিলেও
  // ব্রাউজার ট্যাব/বুকমার্ক/সার্চে বাংলা শিরোনামই থেকে যেত।
  const lang = await getLang();
  return {
    title: lang === "en" ? "Find Blood Donors" : "রক্তদাতা খুঁজুন (Find Blood Donors)",
    description:
      "Find volunteer blood donors in Sunamganj and Sylhet Division through Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ). রক্তের গ্রুপ ও এলাকা অনুযায়ী রক্তদাতাদের খুঁজুন।",
    alternates: { canonical: "/donors" },
    openGraph: {
      title: lang === "en" ? "Find Blood Donors | Shantichakra Blood Society Sunamganj" : "রক্তদাতা খুঁজুন (Find Blood Donors) | Shantichakra Blood Society Sunamganj",
      description:
        "Find volunteer blood donors in Sunamganj and Sylhet Division through Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ). রক্তের গ্রুপ ও এলাকা অনুযায়ী রক্তদাতাদের খুঁজুন।",
      url: absoluteUrl("/donors"),
      type: "website",
    },
  };
}

function textParam(record: SearchParamsRecord, key: string): string {
  const value = record[key];
  return typeof value === "string" ? value.trim() : "";
}

export default async function DonorsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsRecord>;
}) {
  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  const record = await searchParams;
  const rawPage = Number.parseInt(textParam(record, "page") || "1", 10);
  const rawRequest = textParam(record, "request");
  const initial: DonorDirectoryInitial = {
    group: textParam(record, "group"),
    district: textParam(record, "district"),
    upazila: textParam(record, "upazila"),
    q: textParam(record, "q").slice(0, 80),
    page: Number.isFinite(rawPage) ? Math.min(10000, Math.max(1, rawPage)) : 1,
    requestId: looksLikeRequestId(rawRequest) ? rawRequest : null,
    available: textParam(record, "available") === "1",
    nearDistrict: textParam(record, "near_district").slice(0, 80),
    nearUpazila: textParam(record, "near_upazila").slice(0, 80),
  };
  return (
    <>
      <ToolView tool="donors" />
      <Breadcrumbs
        items={[
          { name: tx("হোম"), href: "/" },
          { name: tx("রক্তদাতা খুঁজুন"), href: "/donors" },
        ]}
      />
      <DonorsClient initial={initial} />
    </>
  );
}
