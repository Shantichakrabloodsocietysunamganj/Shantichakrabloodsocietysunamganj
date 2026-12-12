import type { Metadata } from "next";
import { site } from "@/data/site";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { absoluteUrl } from "@/lib/site-url";

export async function generateMetadata(): Promise<Metadata> {
  // স্ট্যাটিক metadata কুকি পড়তে পারে না — তাই ইংরেজি বেছে নিলেও
  // ব্রাউজার ট্যাব/বুকমার্ক/সার্চে বাংলা শিরোনামই থেকে যেত।
  const lang = await getLang();
  return {
    title: lang === "en" ? "Privacy Policy" : "গোপনীয়তা নীতি (Privacy Policy)",
    description:
      "Privacy policy of Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ). তথ্য সংগ্রহ, সুরক্ষা ও ব্যবহার সম্পর্কিত গোপনীয়তা নীতি।",
    alternates: { canonical: "/privacy" },
    openGraph: {
      title:
        lang === "en" ? "Privacy Policy | Shantichakra Blood Society Sunamganj" : "গোপনীয়তা নীতি (Privacy Policy) | Shantichakra Blood Society Sunamganj",
      description:
        "Privacy policy of Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ). তথ্য সংগ্রহ, সুরক্ষা ও ব্যবহার সম্পর্কিত গোপনীয়তা নীতি।",
      url: absoluteUrl("/privacy"),
      type: "website",
    },
  };
}

export default async function PrivacyPage() {
  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  return (
    <div className="container-page max-w-3xl py-12">
      <Breadcrumbs
        items={[
          { name: tx("হোম"), href: "/" },
          { name: tx("গোপনীয়তা নীতি"), href: "/privacy" },
        ]}
      />
      <span className="eyebrow">{tx("গোপনীয়তা")}</span>
      <h1 className="page-title mt-3">{tx("গোপনীয়তা নীতি")}</h1>
      <p className="mt-2 text-sm text-ink-3">{tx("সর্বশেষ আপডেট: ২০২৬")}</p>
      <div className="card mt-6 space-y-4 p-6 text-sm leading-relaxed text-ink-2 sm:p-8">
        <p>
          {tx(site.name)}{" "}
          {tx(
            "আপনার গোপনীয়তা সম্মান করে। এই নীতিটি ব্যাখ্যা করে আমরা কী তথ্য সংগ্রহ করি এবং কীভাবে ব্যবহার করি।",
          )}
        </p>
        <h2 className="text-lg font-bold text-ink">
          {tx("আমরা যা সংগ্রহ করি")}
        </h2>
        <p>
          {tx(
            "রক্তদাতা হিসেবে নিবন্ধন বা রক্তের অনুরোধ করার সময় আপনার নাম, ফোন নম্বর, রক্তের গ্রুপ ও এলাকার তথ্য সংগ্রহ করা হয়।",
          )}
        </p>
        <h2 className="text-lg font-bold text-ink">
          {tx("তথ্য ব্যবহার ও সংরক্ষণ")}
        </h2>
        <p>{lang === "en" ? "Information is used for blood-donation coordination and running the service. Hosting, database and configured AI providers may process information needed to operate their services." : "তথ্য রক্তদান সমন্বয় ও সেবা পরিচালনায় ব্যবহৃত হয়। হোস্টিং, ডেটাবেস এবং কনফিগার করা AI সরবরাহকারীরা তাঁদের সেবা চালাতে প্রয়োজনীয় তথ্য প্রক্রিয়া করতে পারেন।"}</p>
        <h2 className="text-lg font-bold text-ink">{lang === "en" ? "AI assistant and voice" : "AI সহকারী ও ভয়েস"}</h2>
        <p>{lang === "en" ? "Chat messages are saved in your browser and may be sent to a configured AI provider. Use the clear-chat control to remove the local conversation. Voice recognition may be processed by your browser provider. Playback uses voices reported as local by the browser, but their privacy depends on your device and browser. Do not include personal or medical details in the chat or voice input." : "চ্যাট বার্তা আপনার ব্রাউজারে সংরক্ষিত হয় এবং কনফিগার করা AI সরবরাহকারীর কাছে পাঠানো হতে পারে। স্থানীয় কথোপকথন মুছতে চ্যাট মুছুন নিয়ন্ত্রণ ব্যবহার করুন। ভয়েস শনাক্তকরণ ব্রাউজার সরবরাহকারীর মাধ্যমে প্রক্রিয়াকৃত হতে পারে। শোনানোর জন্য ব্রাউজারে স্থানীয় হিসেবে চিহ্নিত ভয়েস ব্যবহৃত হয়; এর গোপনীয়তা ডিভাইস ও ব্রাউজারের ওপর নির্ভর করে। চ্যাট বা ভয়েসে ব্যক্তিগত বা চিকিৎসাসংক্রান্ত তথ্য দেবেন না।"}</p>
        <h2 className="text-lg font-bold text-ink">{tx("নিরাপত্তা")}</h2>
        <p>
          {tx(
            "তথ্য Supabase-এ Row Level Security (RLS) দিয়ে সুরক্ষিতভাবে সংরক্ষিত থাকে। সাধারণ ব্যবহারকারী অন্যের তথ্য মুছতে বা পরিবর্তন করতে পারে না।",
          )}
        </p>
        <h2 className="text-lg font-bold text-ink">
          {tx("ফোন নম্বরের গোপনীয়তা")}
        </h2>
        <p>
          {tx(
            "রক্তদাতা বা অনুরোধকারীর ফোন নম্বর ওয়েবপেজের প্রাথমিক HTML-এ রাখা হয় না। 'কল' বা 'WhatsApp' বাটনে ক্লিক করলেই নম্বরটি একটি সুরক্ষিত প্রক্রিয়ায় দেখা যায়।",
          )}
        </p>
        <h2 className="text-lg font-bold text-ink">
          {tx("যোগাযোগের ক্লিক লগ ও IP হ্যাশিং")}
        </h2>
        <p>{lang === "en" ? "Contact access can be logged to prevent abuse, including a hashed IP identifier. A hash is not a guarantee of anonymity and may be matched or guessed. Other service providers may process network information under their own policies." : "অপব্যবহার রোধে যোগাযোগের তথ্য দেখার ঘটনা এবং হ্যাশ করা IP শনাক্তকারী লগ হতে পারে। হ্যাশ সম্পূর্ণ বেনামিত্ব নিশ্চিত করে না; অনুমান বা মিলিয়ে শনাক্ত করা সম্ভব হতে পারে। অন্য সেবা সরবরাহকারীরাও তাঁদের নীতি অনুযায়ী নেটওয়ার্ক তথ্য প্রক্রিয়া করতে পারেন।"}</p>
        <h2 className="text-lg font-bold text-ink">
          {tx("তথ্য সংরক্ষণের মেয়াদ (Retention)")}
        </h2>
        <p>{lang === "en" ? "The following are intended retention periods. Actual cleanup depends on the scheduled process; contact us to request deletion or confirmation." : "নিচের সময়সীমাগুলো নির্ধারিত লক্ষ্য। প্রকৃত অপসারণ নির্ধারিত প্রক্রিয়া চালু থাকার ওপর নির্ভরশীল; মুছে ফেলা বা নিশ্চিতকরণের জন্য যোগাযোগ করুন।"}</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>{tx("যোগাযোগের ক্লিক লগ: ৯০ দিন")}</li>
          <li>{tx("হ্যাশ করা IP লগ: ৯০ দিন")}</li>
          <li>{tx("অ্যাডমিন কার্যকলাপ লগ: ১৮০ দিন")}</li>
          <li>
            {tx(
              "মুছে ফেলা রক্তদাতা/অনুরোধ রেকর্ড: ১৮০ দিন পর স্থায়ীভাবে মুছে ফেলা হয়",
            )}
          </li>
          <li>{tx("সম্পন্ন/বাতিল রক্তের অনুরোধ: ৩৬৫ দিন পর আর্কাইভ হয়")}</li>
        </ul>
        <h2 className="text-lg font-bold text-ink">
          {tx("দাতার opt-out (তালিকা থেকে লুকানো)")}
        </h2>
        <p>
          {tx(
            "রক্তদাতা চাইলে তাঁর নাম/রক্তের গ্রুপ/উপজেলা প্রকাশ্য ডিরেক্টরি থেকে লুকিয়ে রাখতে পারেন। এর জন্য আমাদের ইমেইলে অনুরোধ করলেই তা কার্যকর করা হয়।",
          )}
        </p>
        <h2 className="text-lg font-bold text-ink">
          {tx("তথ্য সংশোধন বা মুছে ফেলার অনুরোধ")}
        </h2>
        <p>
          {tx(
            "আপনি যেকোনো সময় আপনার নিবন্ধিত তথ্য সংশোধন, আপডেট অথবা আমাদের ডেটাবেস থেকে মুছে ফেলার অনুরোধ করতে পারেন। এ জন্য আমাদের ইমেইল (",
          )}
          {site.email}
          {tx(") অথবা যোগাযোগ পৃষ্ঠার মাধ্যমে আমাদের জানান।")}
        </p>
        <h2 className="text-lg font-bold text-ink">{tx("যোগাযোগ")}</h2>
        <p>
          {tx("গোপনীয়তা নীতি সম্পর্কে কোনো জিজ্ঞাসা থাকলে যোগাযোগ করুন:")}{" "}
          {site.email} {tx("অথবা ফোনে:")} {site.phone}।
        </p>
      </div>
    </div>
  );
}
