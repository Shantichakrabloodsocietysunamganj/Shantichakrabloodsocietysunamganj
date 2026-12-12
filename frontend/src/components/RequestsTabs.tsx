import Tabs from "@/components/ui/Tabs";
import { getLang } from "@/lib/i18n-server";
import { tr } from "@/lib/i18n";

/**
 * RequestsTabs — listed blood-request records in two views.
 * আগে `/requests` ও `/blood-seekers` দুটি স্বতন্ত্র পেজ ছিল, তাই
 * ইউজার বুঝতেই পারত না কোনটি কোথায়। এখন একটি tab switcher, URL অপরিবর্তিত।
 */
export default async function RequestsTabs() {
  const lang = await getLang();
  return (
    <Tabs
      ariaLabel={tr("Blood request views", lang)}
      items={[
        { href: "/requests", label: tr("Request list", lang) },
        {
          href: "/blood-seekers",
          label: tr("Request listings", lang),
        },
      ]}
      className="mb-4"
    />
  );
}
