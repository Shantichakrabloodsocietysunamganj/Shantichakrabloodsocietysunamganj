import ContentReviewNotice from "@/components/ContentReviewNotice";
import type { Metadata } from "next";
import { site } from "@/data/site";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import CookiePreferencesButton from "@/components/CookiePreferencesButton";
import { tr } from "@/lib/i18n";
import { Card } from "@/components/ui/Card";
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
      <ContentReviewNotice page="privacy" lang={lang} />
      <span className="eyebrow">{tx("গোপনীয়তা")}</span>
      <h1 className="page-title mt-3">{tx("গোপনীয়তা নীতি")}</h1>
      <p className="mt-2 text-sm text-ink-3">{tx("সর্বশেষ আপডেট: ২০২৬")}</p>
      <Card className="mt-6 space-y-4 p-6 text-sm leading-relaxed text-ink-2 sm:p-8">
        <p>
          {tx(site.name)}{" "}
          {tx(
            "এই নীতিতে বলা হয়েছে সাইটে কী তথ্য সংগ্রহ করা হয় এবং তা কীভাবে ব্যবহার করা হয়।",
          )}
        </p>
        <h2 className="text-lg font-bold text-ink">
          {tx("আমরা যা সংগ্রহ করি")}
        </h2>
        <p>
          {tx(
            "কোন ফর্ম ব্যবহার করছেন তার ওপর নির্ভর করে নাম, যোগাযোগের তথ্য, রক্তের গ্রুপ, এলাকা, অনুরোধের বিবরণ বা আপনার দেওয়া অন্য তথ্য সংগ্রহ হতে পারে। শুধু ফর্মে প্রয়োজনীয় তথ্য দিন; অপ্রয়োজনীয় ব্যক্তিগত বা চিকিৎসাসংক্রান্ত তথ্য দেবেন না।",
          )}
        </p>
        <h2 className="text-lg font-bold text-ink">
          {tx("তথ্য ব্যবহার ও সংরক্ষণ")}
        </h2>
        <p>{lang === "en" ? "Information is used for blood-donation coordination and running the service. Hosting, database and configured AI providers may process information needed to operate their services." : "তথ্য রক্তদান সমন্বয় ও সেবা পরিচালনায় ব্যবহৃত হয়। হোস্টিং, ডেটাবেস এবং কনফিগার করা AI সরবরাহকারীরা তাঁদের সেবা চালাতে প্রয়োজনীয় তথ্য প্রক্রিয়া করতে পারেন।"}</p>
        <h2 className="text-lg font-bold text-ink">{lang === "en" ? "Optional analytics" : "ঐচ্ছিক অ্যানালিটিক্স"}</h2>
        <p>{lang === "en" ? "If a Google Analytics measurement ID is configured, its script loads only after you choose Allow analytics. Choosing Essential only prevents analytics from loading. Your choice is stored in this browser and can be changed below. If you withdraw permission after the script has loaded, analytics collection is disabled for this browser, but data already sent cannot be recalled." : "Google Analytics ID কনফিগার করা থাকলে, আপনি ‘অ্যানালিটিক্স অনুমোদন’ বেছে নেওয়ার পরেই এর script লোড হয়। ‘শুধু প্রয়োজনীয়’ বেছে নিলে অ্যানালিটিক্স লোড হয় না। পছন্দটি এই ব্রাউজারে সংরক্ষিত থাকে এবং নিচে পরিবর্তন করা যায়। script লোড হওয়ার পর অনুমতি প্রত্যাহার করলে এই ব্রাউজারে অ্যানালিটিক্স সংগ্রহ বন্ধ হয়, তবে ইতিমধ্যে পাঠানো তথ্য ফিরিয়ে নেওয়া যায় না।"}</p>
        <CookiePreferencesButton />
        <h2 className="text-lg font-bold text-ink">{lang === "en" ? "AI assistant and voice" : "AI সহকারী ও ভয়েস"}</h2>
        <p>{lang === "en" ? "Chat messages are saved in your browser and may be sent to a configured AI provider. Use the clear-chat control to remove the local conversation. Voice recognition may be processed by your browser provider. Playback uses voices reported as local by the browser, but their privacy depends on your device and browser. Do not include personal or medical details in the chat or voice input." : "চ্যাট বার্তা আপনার ব্রাউজারে সংরক্ষিত হয় এবং কনফিগার করা AI সরবরাহকারীর কাছে পাঠানো হতে পারে। স্থানীয় কথোপকথন মুছতে চ্যাট মুছুন নিয়ন্ত্রণ ব্যবহার করুন। ভয়েস শনাক্তকরণ ব্রাউজার সরবরাহকারীর মাধ্যমে প্রক্রিয়াকৃত হতে পারে। শোনানোর জন্য ব্রাউজারে স্থানীয় হিসেবে চিহ্নিত ভয়েস ব্যবহৃত হয়; এর গোপনীয়তা ডিভাইস ও ব্রাউজারের ওপর নির্ভর করে। চ্যাট বা ভয়েসে ব্যক্তিগত বা চিকিৎসাসংক্রান্ত তথ্য দেবেন না।"}</p>
        <h2 className="text-lg font-bold text-ink">{tx("নিরাপত্তা")}</h2>
        <p>
          {tx(
            "সাইটের তথ্য সুরক্ষিত সার্ভারে রাখা হয় এবং কেবল অনুমতিপ্রাপ্ত স্বেচ্ছাসেবকেরা দেখতে পান। প্রয়োজনের অতিরিক্ত ব্যক্তিগত বা চিকিৎসাসংক্রান্ত তথ্য দেবেন না।",
          )}
        </p>
        <h2 className="text-lg font-bold text-ink">
          {tx("Public request listings")}
        </h2>
        <p>
          {tx(
            "Blood requests are public. A request shows the patient's name, the contact name and your note to anyone visiting the site. Provide only what is necessary and never put phone numbers or private medical details in the note.",
          )}
        </p>
        <h2 className="text-lg font-bold text-ink">
          {tx("ফোন নম্বরের গোপনীয়তা")}
        </h2>
        <p>
          {tx(
            "প্রকাশ্য দাতা তালিকা বা প্রোফাইলে দাতার ফোন নম্বর দেখানো হয় না। যে কেউ লগইন ছাড়াই নিজের নাম, যোগাযোগ নম্বর ও কারণ দিয়ে নম্বরের অনুরোধ পাঠাতে পারেন। মনোনীত সংগঠন-দায়িত্বশীলরা অনুরোধ দেখে অফলাইনে ফোনে যাচাই করবেন; অনুমোদন না হওয়া পর্যন্ত দাতার নম্বর প্রকাশ হবে না। অনুমোদিত হলে জমার পর পাওয়া ব্যক্তিগত লিংকে সর্বোচ্চ ৭ দিন নম্বর দেখা যায়। লিংক যার কাছে থাকবে সে নম্বর দেখতে পারে, তাই এটি গোপন রাখুন। অনুরোধ ও আবেদনকারীর যোগাযোগের তথ্য ৯০ দিনের মধ্যে মুছে ফেলার লক্ষ্য আছে; প্রকৃত মুছে ফেলা পরিচ্ছন্নতার প্রক্রিয়া চালু থাকার ওপর নির্ভর করে।",
          )}
        </p>
        <p>
          {tx(
            "দাতা-তালিকায় ফোন নম্বর দেখানো হয় না। রক্তের অনুরোধের ফর্মে যোগাযোগের নম্বর নেওয়া হয়, যাতে কল বা WhatsApp করে পরিবারের সঙ্গে যোগাযোগ করা যায়। যে নম্বরে যোগাযোগ করতে আপনি সম্মত, সেটিই দিন — নোটে আবার লিখবেন না।",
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
          <li>{tx("দাতা নম্বর অনুরোধ ও আবেদনকারীর যোগাযোগ তথ্য: ৯০ দিন")}</li>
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
            "রক্তদাতা প্রকাশ্য ডিরেক্টরি থেকে নিজের তথ্য সরানোর অনুরোধ করতে পারেন। ইমেইলে বা যোগাযোগ পৃষ্ঠায় অনুরোধ পাঠান; প্রক্রিয়াকরণ ও নিশ্চিতকরণের জন্য আমাদের সঙ্গে অনুসরণ করুন।",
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
      </Card>
    </div>
  );
}
