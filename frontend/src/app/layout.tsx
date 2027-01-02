import type { Metadata } from "next";
import "./globals.css";
import { site } from "@/data/site";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BackToTop from "@/components/BackToTop";
import ScrollProgress from "@/components/ScrollProgress";
import FloatingActions from "@/components/FloatingActions";
import BottomNav from "@/components/BottomNav";
import PublicChrome, { MainRegion } from "@/components/PublicChrome";
import PublicRails from "@/components/rails/PublicRails";
import CookieBanner from "@/components/CookieBanner";
import GoogleAnalytics from "@/components/GoogleAnalytics";
import TrafficPing from "@/components/TrafficPing";
import EmergencyBanner from "@/components/EmergencyBanner";
import { ToastProvider } from "@/components/Toast";
import { ConfirmProvider } from "@/components/ui/ConfirmDialog";
import LanguageProvider from "@/components/LanguageProvider";
import DeferredGlobalTools from "@/components/DeferredGlobalTools";
import OfflineBanner from "@/components/OfflineBanner";
import ClickAnalytics from "@/components/ClickAnalytics";
import { getSession } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { getLang } from "@/lib/i18n-server";
import { tr } from "@/lib/i18n";
import { absoluteUrl } from "@/lib/site-url";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  const lang = await getLang();
  // রুট শিরোনামও ভাষা মানবে — নইলে ইংরেজি পাতার ট্যাবেও বাংলা-মিশ্র ব্র্যান্ড বসে
  const title =
    lang === "en"
      ? "Shantichakra Blood Society Sunamganj — Blood donation & emergency blood service"
      : settings.meta_title ||
        "Shantichakra Blood Society Sunamganj | শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ — রক্তদান ও জরুরি রক্তসেবা";
  const desc =
    settings.meta_description ||
    "Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ) is a community service blood donation organization in Bangladesh providing emergency blood assistance across Sunamganj and Sylhet. সুনামগঞ্জ ও সিলেট বিভাগে স্বেচ্ছায় রক্তদান, রক্তদাতা খোঁজা ও জরুরি রক্তসেবায় আমাদের সঙ্গে যুক্ত হন।";
  const keywords = settings.meta_keywords
    ? settings.meta_keywords.split(",").map((s) => s.trim())
    : [
        "Shantichakra Blood Society Sunamganj",
        "Shantichakra Blood Society",
        "Shantichakra Blood Society Bangladesh",
        "Shantichakra blood donation",
        "blood donation Sunamganj",
        "blood donor Sunamganj",
        "emergency blood support Sunamganj",
        "শান্তিচক্র ব্লাড সোসাইটি",
        "শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ",
        "সুনামগঞ্জ রক্তদান",
        "সুনামগঞ্জ রক্তদাতা",
        "সুনামগঞ্জ রক্তের প্রয়োজন",
        "সুনামগঞ্জ জরুরি রক্ত",
        "শান্তিগঞ্জ রক্তদাতা",
        "সিলেট বিভাগ রক্তদাতা",
        "সিলেট রক্তদান সংগঠন",
        "সুনামগঞ্জ স্বেচ্ছাসেবী সংগঠন",
        "রক্তদাতা খুঁজুন",
        "রক্তদাতা হিসেবে নিবন্ধন",
        "জরুরি রক্তের অনুরোধ",
        "A+ রক্তদাতা সুনামগঞ্জ",
        "B+ রক্তদাতা সুনামগঞ্জ",
        "O+ রক্তদাতা সুনামগঞ্জ",
        "জরুরি রক্ত সেবা সুনামগঞ্জ",
      ];

  return {
    title: { default: title, template: "%s | Shantichakra Blood Society Sunamganj" },
    description: desc,
    keywords,
    metadataBase: new URL(absoluteUrl("/")),
    robots: { index: true, follow: true, googleBot: { index: true, follow: true } },
    openGraph: {
      title,
      description: desc,
      type: "website",
      locale: lang === "en" ? "en_US" : "bn_BD",
      siteName: "Shantichakra Blood Society Sunamganj",
      url: absoluteUrl("/"),
      images: [
        { url: settings.og_image || "/opengraph-image", width: 1200, height: 630, alt: title },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: desc,
      images: [settings.og_image || "/opengraph-image"],
    },
    alternates: {
      canonical: "/",
    },
    verification: { google: process.env.GOOGLE_SITE_VERIFICATION },
    category: "health",
  };
}

export const viewport = { themeColor: "#0b4f9c", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { profile } = await getSession();
  const settings = await getSettings();
  const lang = await getLang();

  const SITE_URL = absoluteUrl("/");
  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": ["Organization", "NGO"],
    name: "Shantichakra Blood Society Sunamganj",
    alternateName: "শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ",
    url: SITE_URL,
    logo: settings.logo_url || `${SITE_URL}/images/logo.png`,
    description: site.mission.slice(0, 280),
    foundingDate: "2024",
    telephone: settings.phone || site.phone,
    email: settings.email || site.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: "শান্তিগঞ্জ",
      addressLocality: "শান্তিগঞ্জ, সুনামগঞ্জ",
      addressRegion: "সিলেট",
      addressCountry: "BD",
    },
    areaServed: "Sylhet Division, Bangladesh",
    sameAs: [settings.facebook || site.facebook].filter(Boolean),
  };

  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Shantichakra Blood Society Sunamganj",
    alternateName: "শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ",
    url: SITE_URL,
    inLanguage: lang,
    description:
      "Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ) — রক্তদান ও জরুরি রক্তসেবা",
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE_URL}/donors?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <html
      lang={lang}
      data-scroll-behavior="smooth"
      data-analytics={settings.ga_id ? "on" : "off"}
    >
      <head>
        {/* Bengali + Latin typefaces are self-hosted (see src/app/fonts.css),
            so no request goes out to fonts.googleapis.com.
            বাংলা পেজে Hind Siliguri-র সব ওয়েট preload: ফন্ট `font-display:
            swap` হওয়ায় প্রস্তুত হলে লেখায় সঙ্গে সঙ্গে সঠিক ফন্ট ব্যবহৃত হয়;
            প্রথম লোডে fallback-হীন ডিভাইসে tofu থাকার ঝুঁকি কমে। আগেই এলে
            লেআউট-শিফটও কম থাকে। ইংরেজি পেজে বাংলা সাবসেট লাগে না। */}
        {lang === "bn" &&
          ["400", "500", "600", "700"].map((w) => (
            <link
              key={w}
              rel="preload"
              href={`/fonts/hind-siliguri-bengali-${w}-normal.woff2`}
              as="font"
              type="font/woff2"
              crossOrigin="anonymous"
            />
          ))}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem('theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark');}}catch(e){}`,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
      </head>
      <body className="font-sans antialiased">
        <GoogleAnalytics measurementId={settings.ga_id} />
        {/* কুকি-হীন পেজ-ভিউ গণনা — ব্যর্থ হলেও কিছুই দেখায় না */}
        <TrafficPing />
        <LanguageProvider lang={lang}>
          <ToastProvider>
            <ConfirmProvider>
              <a
                href="#main"
                className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-toast focus:rounded-lg focus:bg-brand-600 focus:px-4 focus:py-2 focus:text-white"
              >
                {tr("মূল বিষয়বস্তুতে যান", lang)}
              </a>
              <ScrollProgress />
              {/* /admin/*-এ পাবলিক নেভবার/ফুটার/ফ্লোটিং বাটন/মোবাইল ট্যাব
                  বসে না — অ্যাডমিনের নিজের শেল আছে (`PublicChrome`)। */}
              <PublicChrome>
                <Navbar profile={profile} logoUrl={settings.logo_url} lang={lang} />
                <EmergencyBanner />
              </PublicChrome>
              {/* মোবাইলে BottomNav ৬৮px উঁচু, স্থির — ফুটারের শেষ লিংক ও কপিরাইট
                  তার নিচে ঢুকে যেত। তাই ওই উচ্চতা সমান ফাঁকা জায়গা রাখা হয়
                  (safe-area ছাড়া, ওটা nav নিজেই যোগ করে; অ্যাডমিনে ট্যাব নেই,
                  তাই ফাঁকাও নেই)। */}
              <MainRegion>
                <PublicRails
                  profile={profile}
                  emergencyPhone={settings.phone || site.phone}
                >
                  {children}
                </PublicRails>
              </MainRegion>
              <PublicChrome>
                <Footer settings={settings} lang={lang} className="pb-[4.25rem] lg:pb-0" />
                <BackToTop />
                <FloatingActions />
                <BottomNav profile={profile} />
              </PublicChrome>
              <DeferredGlobalTools />
              <OfflineBanner />
              <ClickAnalytics />
              <CookieBanner />
            </ConfirmProvider>
          </ToastProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
