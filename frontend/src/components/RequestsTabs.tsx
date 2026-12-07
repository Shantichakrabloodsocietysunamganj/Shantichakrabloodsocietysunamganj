import Tabs from "@/components/ui/Tabs";
import { getLang } from "@/lib/i18n-server";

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
      ariaLabel={en ? "Blood request views" : "রক্তের অনুরোধের ভিউ"}
      items={[
        { href: "/requests", label: en ? "Request list" : "অনুরোধ তালিকা" },
        {
          href: "/blood-seekers",
          label: en ? "Live seekers" : "লাইভ রক্তপ্রার্থী",
        },
      ]}
      className="mb-4"
    />
  );
}
