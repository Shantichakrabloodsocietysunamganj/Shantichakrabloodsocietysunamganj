import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import BloodGroupBadge from "@/components/BloodGroupBadge";
import { site } from "@/data/site";
import { notFound } from "next/navigation";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { SITE_URL } from "@/lib/site-url";

// Public profile reads use the explicit phone-free public_donor_directory projection.

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const lang = await getLang();
  const supabase = await createClient();
  const { data: donor } = await supabase
    .from("public_donor_directory")
    .select("full_name, blood_group, district, upazila")
    .eq("id", id)
    .maybeSingle();

  const title = lang === "en"
    ? "Public donor listing record | Shantichakra Blood Society"
    : "রক্তদাতার তালিকার তথ্য | শান্তিচক্র ব্লাড সোসাইটি";
  if (!donor) return { title };

  const description = lang === "en"
    ? "A public donor-listing record. Production consent and privacy filters have not been independently verified."
    : "প্রকাশ্য দাতা-তালিকার রেকর্ড। চালু সাইটে সম্মতি ও গোপনীয়তার ফিল্টার স্বাধীনভাবে যাচাই করা হয়নি।";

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
  const { data: donor } = await supabase
    .from("public_donor_directory")
    .select("id, full_name, blood_group, district, upazila")
    .eq("id", id)
    .maybeSingle();

  if (!donor) notFound();

  const pageUrl = `${SITE_URL}/donor/${donor.id}`;
  const qr = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&margin=8&data=${encodeURIComponent(pageUrl)}`;

  return (
    <div className="container-page py-12">
      <div className="mx-auto max-w-lg">
        <div className="card overflow-hidden">
          <div className="bg-gradient-to-r from-brand-700 to-brand-600 px-6 py-5 text-center text-white">
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-100">
              {tx(site.shortName)} {tx("• প্রকাশ্য দাতা-তালিকার রেকর্ড")}
            </p>
            <h1 className="mt-1 text-xl font-bold">{donor.full_name}</h1>
          </div>

          <div className="p-6">
            <div className="flex flex-col items-center gap-5 sm:flex-row">
              <div className="rounded-2xl bg-surface p-3 ring-1 ring-line">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qr} alt={tx("প্রকাশ্য দাতা-তালিকার QR কোড")} width={150} height={150} />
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

            <p className="mt-5 rounded-xl bg-surface-2 p-4 text-center text-sm text-ink-2">
              {tx(
                "এই পাতায় public listing query থেকে নাম, রক্তের গ্রুপ ও এলাকা দেখানো হয়। চালু সাইটে সম্মতি ও গোপনীয়তার ফিল্টার স্বাধীনভাবে যাচাই করা হয়নি।",
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
