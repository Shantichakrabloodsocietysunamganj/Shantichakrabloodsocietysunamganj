import type { Metadata } from "next";
import DonorPhoneRequestStatus from "@/components/donors/DonorPhoneRequestStatus";
import { getLang } from "@/lib/i18n-server";
import { tr } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  return {
    title: tr("দাতা নম্বর অনুরোধের অবস্থা", lang),
    robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
  };
}

export default function DonorContactPage() {
  return <DonorPhoneRequestStatus />;
}
