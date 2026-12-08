import Tabs from "@/components/ui/Tabs";
import { getLang } from "@/lib/i18n-server";
import { tr } from "@/lib/i18n";

/**
 * RequestsTabs — একই লাইভ রক্তের অনুরোধের দুই ভিউ এক জায়গায়।
 * আগে `/requests` ও `/blood-seekers` দুটি স্বতন্ত্র পেজ ছিল, তাই
 * ইউজার বুঝতেই পারত না কোনটি কোথায়। এখন একটি tab switcher, URL অপরিবর্তিত।
 */
export default async function RequestsTabs() {
  const lang = await getLang();
  const en = lang === "en";
  return (
    <Tabs
      ariaLabel={tr("Blood request views", lang)}
      items={[
        { href: "/requests", label: tr("Request list", lang) },
        {
          href: "/blood-seekers",
          label: tr("Live seekers", lang),
        },
      ]}
      className="mb-4"
    />
  );
}
