import type { Metadata } from "next";
import { getLang } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  return {
    title:
      lang === "en"
        ? "Choose a new password | Shantichakra Blood Society Sunamganj"
        : "নতুন পাসওয়ার্ড | শান্তিচক্র ব্লাড সোসাইটি",
    // পাসওয়ার্ড পাতা কখনো সার্চে আসা উচিত নয়
    robots: { index: false, follow: false },
  };
}

export default function ResetPasswordLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
