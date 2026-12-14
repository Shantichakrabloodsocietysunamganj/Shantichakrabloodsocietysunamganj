import type { Metadata } from "next";
import RevealClient from "./RevealClient";
import { getLang } from "@/lib/i18n-server";

// ব্যক্তিগত লিংক — সার্চ ইঞ্জিনে যাওয়া চলবে না, রেফারারও পাঠানো হয় না।
// (স্ট্যাটিক `metadata` নয় — গেট নিয়মে সব পৃষ্ঠার শিরোনাম generateMetadata-র।)
export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  return {
    title: lang === "en" ? "Reveal number" : "নম্বর দেখুন",
    robots: { index: false, follow: false, nocache: true },
    referrer: "no-referrer",
    alternates: { canonical: "/donors-roster" },
  };
}

function isValidToken(token: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token);
}

export default async function RevealPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  // ভুল গঠনের টোকেন দিয়ে ডেটাবেসে ডাক না পাঠিয়ে সরাসরি "পাওয়া যায়নি"
  return <RevealClient token={isValidToken(token) ? token : ""} />;
}
