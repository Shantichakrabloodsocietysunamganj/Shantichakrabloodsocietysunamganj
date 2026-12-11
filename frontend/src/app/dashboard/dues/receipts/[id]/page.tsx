import type { Metadata } from "next";
import { getLang } from "@/lib/i18n-server";
import ReceiptPrint from "./ReceiptPrint";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  return {
    title: lang === "en" ? "Dues receipt | Shantichakra" : "চাঁদার রসিদ | শান্তিচক্র",
    robots: { index: false, follow: false },
  };
}

export default async function ReceiptPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ReceiptPrint id={id} />;
}
