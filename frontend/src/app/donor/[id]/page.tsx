import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import BloodGroupBadge from "@/components/BloodGroupBadge";
import { site } from "@/data/site";
import { notFound } from "next/navigation";
import { UsersRound } from "lucide-react";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import PublicRecordQr from "@/components/PublicRecordQr";
import { SITE_URL } from "@/lib/site-url";
import Reveal from "@/components/Reveal";
import { Card, CardBody } from "@/components/ui/Card";
import { Callout } from "@/components/ui/Callout";

// Public profile reads use the explicit phone-free public_donor_directory projection.

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const lang = await getLang();
  const supabase = await createClient();
  const { data: donor, error } = await supabase
    .from("public_donor_directory")
    .select("full_name, blood_group, district, upazila")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Public record unavailable");

  const title = lang === "en"
    ? "Public donor listing record | Shantichakra Blood Society"
    : "রক্তদাতার তালিকার তথ্য | শান্তিচক্র ব্লাড সোসাইটি";
  if (!donor) return { title, robots: { index: false, follow: false, googleBot: { index: false, follow: false } } };

  const description = lang === "en"
    ? "A donor registered with the society. The phone number is never shown publicly."
    : "সমিতির সঙ্গে যুক্ত একজন রক্তদাতা। ফোন নম্বর কখনো প্রকাশ্যে দেখানো হয় না।";

  return {
    title,
    description,
    robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
    alternates: { canonical: `/donor/${id}` },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/donor/${id}`,
      type: "profile",
    },
    twitter: { card: "summary", title, description },
  };
}

export default async function DonorVerifyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lang = await getLang();
  const tx = (value: string) => tr(value, lang);
  const supabase = await createClient();
  const { data: donor, error } = await supabase
    .from("public_donor_directory")
    .select("id, full_name, blood_group, district, upazila")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Public record unavailable");

  if (!donor) notFound();

  const pageUrl = `${SITE_URL}/donor/${donor.id}`;

  return (
    <div className="container-page py-12">
      <div className="mx-auto max-w-lg">
        <Reveal variant="scale">
        <Card className="overflow-hidden">
          {/* Facebook-style public profile header: circular identity avatar,
              a real page heading, and the existing public-record subtitle. */}
          <div className="flex items-start gap-4 border-b border-line bg-surface-2/60 p-5 sm:p-6">
            <span
              aria-hidden="true"
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-tint font-display text-2xl font-bold text-on-tint ring-1 ring-brand-100"
            >
              {donor.full_name.trim().charAt(0).toUpperCase() || "?"}
            </span>
            <div className="min-w-0">
              <h1 className="break-words font-display text-title-xs font-bold tracking-tight text-ink">
                {donor.full_name}
              </h1>
              <p className="mt-1.5 flex items-start gap-1.5 text-ui-xs leading-5 text-ink-2">
                <UsersRound className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-3" aria-hidden="true" />
                <span>{tx(site.shortName) + " " + tx("• প্রকাশ্য দাতা-তালিকার রেকর্ড")}</span>
              </p>
            </div>
          </div>
          <CardBody className="p-6">
            <div className="flex flex-col items-center gap-5 sm:flex-row">
              <div className="rounded-2xl bg-surface p-3 ring-1 ring-line">
                <PublicRecordQr value={pageUrl} label={tx("প্রকাশ্য দাতা-তালিকার QR কোড")} />
              </div>

              <div className="flex-1 space-y-4">
                <div className="flex items-center gap-3">
                  <BloodGroupBadge group={donor.blood_group} size="lg" />
                  <div>
                    <p className="text-xs text-ink-3">{tx("রক্তের গ্রুপ")}</p>
                    <p className="font-bold text-ink">{donor.blood_group}</p>
                  </div>
                </div>
                <div>
                  <p className="text-xs text-ink-3">{tx("এলাকা")}</p>
                  <p className="font-medium text-ink">
                    {[donor.district, donor.upazila].filter(Boolean).join(", ")}
                  </p>
                </div>

              </div>
            </div>

            <Callout tone="info">
              {tx(
                "এই পাতায় দাতার নাম, রক্তের গ্রুপ ও এলাকা দেখা যায় — ফোন নম্বর নয়।",
              )}
            </Callout>
          </CardBody>
        </Card>
      </Reveal>
      </div>
    </div>
  );
}
