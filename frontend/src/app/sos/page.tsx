import type { Metadata } from "next";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import SosClient from "./SosClient";
import { absoluteUrl } from "@/lib/site-url";
import { looksLikeRequestId } from "@/lib/sos";
import { createClient } from "@/lib/supabase/server";
import { sosInitialFromRequest, type SosInitialValues } from "@/lib/sosPrefill";
import ToolView from "@/components/ToolView";

type SosSearchParams = { request?: string | string[] };

function readRequestId(params: SosSearchParams): string {
  const value = typeof params.request === "string" ? params.request.trim() : "";
  return looksLikeRequestId(value) ? value : "";
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<SosSearchParams>;
}): Promise<Metadata> {
  // স্ট্যাটিক metadata কুকি পড়তে পারে না — তাই ইংরেজি বেছে নিলেও
  // ব্রাউজার ট্যাব/বুকমার্ক/সার্চে বাংলা শিরোনামই থেকে যেত।
  const lang = await getLang();
  const prefilled = Boolean(readRequestId(await searchParams));
  return {
    title: lang === "en" ? "Emergency Share" : "SOS শেয়ার মেসেজ — WhatsApp / SMS (Emergency Share)",
    description:
      "Create a ready WhatsApp, SMS or Facebook message for an emergency blood need with Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ).",
    alternates: { canonical: "/sos" },
    // অনুরোধের আইডি থাকলে পাতাটি সার্চে যাওয়া উচিত নয়।
    ...(prefilled
      ? { robots: { index: false, follow: false } }
      : {}),
    openGraph: {
      title: lang === "en" ? "Emergency Share | Shantichakra Blood Society Sunamganj" : "SOS শেয়ার মেসেজ | Shantichakra Blood Society Sunamganj",
      description: "Build a ready emergency blood message and share it on WhatsApp, SMS or Facebook.",
      url: absoluteUrl("/sos"),
      type: "website",
    },
  };
}

export default async function SosPage({
  searchParams,
}: {
  searchParams: Promise<SosSearchParams>;
}) {
  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  const requestId = readRequestId(await searchParams);
  let initial: SosInitialValues | undefined;
  if (requestId) {
    try {
      const supabase = await createClient();
      const { data } = await supabase
        .from("public_blood_requests")
        .select("patient_name, blood_group, units_needed, hospital, district, upazila, needed_date")
        .eq("id", requestId)
        .maybeSingle();
      if (data) initial = sosInitialFromRequest(data);
    } catch {
      // Prefill is a convenience; the form still works without it.
      initial = undefined;
    }
  }
  return (
    <>
      <ToolView tool="sos" />
      <Breadcrumbs
        items={[
          { name: tx("হোম"), href: "/" },
          { name: tx("সেবা"), href: "/services" },
          { name: tx("SOS শেয়ার মেসেজ"), href: "/sos" },
        ]}
      />
      <SosClient initial={initial} />
    </>
  );
}
