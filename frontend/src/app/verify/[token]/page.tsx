import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, ShieldAlert } from "lucide-react";
import { getLang } from "@/lib/i18n-server";
import { tr } from "@/lib/i18n";
import { fetchPublicDonationCertificate } from "@/lib/community-data";
import DonationCertificate from "@/components/community/DonationCertificate";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  return {
    title:
      lang === "en"
        ? "Verify donation certificate | Shantichakra Blood Society"
        : "রক্তদান সার্টিফিকেট যাচাই | শান্তিচক্র ব্লাড সোসাইটি",
    robots: { index: false, follow: false },
  };
}

export default async function VerifyDonationCertificatePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  const cert = token ? await fetchPublicDonationCertificate(token) : null;

  return (
    <div className="container-page py-10">
      <div className="mx-auto max-w-2xl">
        <header className="mb-6 text-center">
          <h1 className="flex items-center justify-center gap-2 font-display text-2xl font-extrabold tracking-tight text-ink">
            <BadgeCheck className="h-6 w-6 text-brand" aria-hidden />
            {tx("Donation certificate verification")}
          </h1>
          <p className="mt-1 text-sm text-ink-2">
            {tx("This page only shows information authorized for public verification.")}
          </p>
        </header>

        {cert ? (
          <DonationCertificate token={token} initial={cert} />
        ) : (
          <div className="rounded-2xl border border-brand-100 bg-surface p-6 text-center">
            <ShieldAlert className="mx-auto h-8 w-8 text-brand" aria-hidden />
            <p className="mt-3 font-semibold text-ink">
              {tx("No verified certificate found for this code.")}
            </p>
            <p className="mt-1 text-sm text-ink-2">
              {tx("The QR code may be invalid, or the donation record has not been verified yet.")}
            </p>
            <Link href="/" className="btn-blood mt-4 min-h-11">
              {tx("Go to homepage")}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
