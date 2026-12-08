import type { Metadata } from "next";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import TrackClient from "./TrackClient";
import { absoluteUrl } from "@/lib/site-url";

export const metadata: Metadata = {
  title: "অনুরোধ ট্র্যাক করুন (Track Blood Request)",
  description:
    "Track a blood request by patient name, hospital or ID at Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ). Phone numbers are never searchable.",
  alternates: { canonical: "/track" },
  robots: { index: true, follow: true },
  openGraph: {
    title: "অনুরোধ ট্র্যাক করুন | Shantichakra Blood Society Sunamganj",
    description: "Check whether a blood request is still live, completed or cancelled.",
    url: absoluteUrl("/track"),
    type: "website",
  },
};

export default async function TrackPage() {
  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  return (
    <>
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
