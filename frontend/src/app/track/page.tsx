import type { Metadata } from "next";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import TrackClient from "./TrackClient";
import { absoluteUrl } from "@/lib/site-url";
import ToolView from "@/components/ToolView";

export async function generateMetadata(): Promise<Metadata> {
  // স্ট্যাটিক metadata কুকি পড়তে পারে না — তাই ইংরেজি বেছে নিলেও
  // ব্রাউজার ট্যাব/বুকমার্ক/সার্চে বাংলা শিরোনামই থেকে যেত।
  const lang = await getLang();
  return {
    title: lang === "en" ? "Track Blood Request" : "অনুরোধ ট্র্যাক করুন (Track Blood Request)",
    description:
      "Track a blood request by patient name, hospital or ID at Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ). Phone numbers are never searchable.",
    alternates: { canonical: "/track" },
    robots: { index: false, follow: false, nocache: true },
    referrer: "no-referrer",
    openGraph: {
      title: lang === "en" ? "Track Blood Request | Shantichakra Blood Society Sunamganj" : "অনুরোধ ট্র্যাক করুন | Shantichakra Blood Society Sunamganj",
      description: "Check whether a blood request is still live, completed or cancelled.",
      url: absoluteUrl("/track"),
      type: "website",
    },
  };
}

export default async function TrackPage() {
  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  return (
    <>
      <ToolView tool="track" />
      <Breadcrumbs
        items={[
          { name: tx("হোম"), href: "/" },
          { name: tx("সেবা"), href: "/services" },
          { name: tx("অনুরোধ ট্র্যাক করুন"), href: "/track" },
        ]}
      />
      <TrackClient />
    </>
  );
}
