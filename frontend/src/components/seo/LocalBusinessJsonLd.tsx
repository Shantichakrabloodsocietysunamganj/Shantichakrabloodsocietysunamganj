import React from "react";
import { site } from "@/data/site";

export default function LocalBusinessJsonLd() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": ["NGO", "LocalBusiness", "Organization"],
    name: "Shantichakra Blood Society Sunamganj",
    alternateName: "শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ",
    url: site.url,
    logo: { "@type": "ImageObject", url: `${site.url}/images/logo.png`, width: 512, height: 512 },
    image: `${site.url}/images/logo.png`,
    description:
      "Shantichakra Blood Society Sunamganj is a voluntary, non-profit blood-donation coordination organisation in Sunamganj, Sylhet. We connect blood donors with patients who need them, run blood-donation camps and offer free blood-group testing.",
    foundingDate: "2024",
    telephone: site.phone,
    email: site.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: "শান্তিগঞ্জ",
      addressLocality: "শান্তিগঞ্জ, সুনামগঞ্জ",
      addressRegion: "সিলেট",
      addressCountry: "BD",
    },
    areaServed: {
      "@type": "AdministrativeArea",
      name: "Sylhet Division, Bangladesh",
    },
    sameAs: [site.facebook, site.whatsapp].filter(Boolean),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}
