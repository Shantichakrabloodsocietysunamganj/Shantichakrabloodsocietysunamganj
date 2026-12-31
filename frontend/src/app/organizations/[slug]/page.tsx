import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Droplet, MapPin, Phone } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getLang } from "@/lib/i18n-server";
import { tr } from "@/lib/i18n";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Callout } from "@/components/ui/Callout";
import { Badge } from "@/components/ui/Badge";
import { SmartImage } from "@/components/ui/SmartImage";
import { absoluteUrl } from "@/lib/site-url";

export const revalidate = 300;

type Org = {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  type: string;
  address: string | null;
  contact_name: string | null;
  contact_phone: string | null;
  donor_count: number;
};

async function getOrg(slug: string): Promise<Org | null> {
  const supabase = await createClient();
  // RPC শুধু সক্রিয় সংগঠন দেয় — সাসপেন্ডেড সংগঠনের পেজ 404 হবে।
  const { data, error } = await supabase.rpc("get_public_organizations");
  if (error) throw new Error("Public organizations unavailable");
  const rows = (data ?? []) as Org[];
  return rows.find((row) => row.slug === slug) ?? null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const org = await getOrg(slug);
  const lang = await getLang();
  if (!org) return {
    title: lang === "en" ? "Organization not found" : "সংগঠন পাওয়া যায়নি",
    robots: { index: false, follow: false },
  };
  const description = lang === "en"
    ? `${org.name} — an organization listed with Shantichakra Blood Society Sunamganj.`
    : `${org.name} — শান্তিচক্র ব্লাড সোসাইটি, সুনামগঞ্জের সংগঠন তালিকায় প্রকাশিত তথ্য।`;
  return {
    title: lang === "en" ? `${org.name} | Shantichakra Blood Society` : `${org.name} | শান্তিচক্র ব্লাড সোসাইটি`,
    description,
    alternates: { canonical: `/organizations/${org.slug}` },
    openGraph: {
      title: org.name,
      description,
      locale: lang === "en" ? "en_US" : "bn_BD",
      url: absoluteUrl(`/organizations/${org.slug}`),
      type: "website",
    },
  };
}

export default async function OrganizationPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const org = await getOrg(slug);
  if (!org) notFound();

  const lang = await getLang();
  const tx = (text: string) => tr(text, lang);
  // Reuse the public aggregate returned for the organization list. Reading
  // raw donor rows here produced different totals for different RLS sessions.
  const totalDonors = org.donor_count;
  const supabase = await createClient();
  // Additive migration: keep the safe total if this RPC is not rolled out yet.
  const { data: groupRows, error: groupError } = await supabase.rpc("get_public_org_blood_counts", { p_org_id: org.id });
  const groups = !groupError && Array.isArray(groupRows) && groupRows.length === 8
    ? groupRows as { blood_group: string; donor_count: number }[]
    : null;

  return (
    <div className="container-page py-8 sm:py-12">
      <Breadcrumbs
        items={[
          { name: tx("হোম"), href: "/" },
          { name: tx("সহযোগী সংগঠন"), href: "/organizations" },
          { name: org.name, href: `/organizations/${org.slug}` },
        ]}
      />

      <header className="flex flex-wrap items-center gap-4">
        {org.logo_url ? (
          <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-surface-2 p-1">
            <SmartImage src={org.logo_url} alt="" sizes="64px" className="object-contain" />
          </div>
        ) : (
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-600 font-display text-2xl font-extrabold text-white">
            {org.name.charAt(0)}
          </span>
        )}
        <div className="min-w-0">
          <h1 className="page-title">{org.name}</h1>
          <Badge tone={org.type === "own" ? "success" : "brand"} className="mt-1">
            {org.type === "own" ? tx("মূল সংগঠন") : tx("সহযোগী সংগঠন")}
          </Badge>
        </div>
      </header>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2" aria-labelledby="org-donors">
          <CardHeader title={tx("দাতা-রেকর্ডের সংখ্যা")} />
          <CardBody>
          {totalDonors === 0 ? (
            <p className="mt-4 text-sm text-ink-2">
              {tx("এই সংগঠনের সারাংশে বর্তমানে কোনো দাতা-রেকর্ড নেই।")}
            </p>
          ) : (
            <>
              <p className="mt-1 text-xs text-ink-3">
                {tx("মোট")}{" "}
                <span className="font-bold text-ink">{totalDonors}</span>{" "}
                {tx("দাতা-রেকর্ড — শুধু মোট সংখ্যা দেখানো হয়েছে, কারও ব্যক্তিগত তথ্য নয়।")}
              </p>

            </>
          )}
          {groups ? (
            <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {groups.map((row) => (
                <li key={row.blood_group} className="flex items-center justify-between rounded-xl border border-line px-3 py-2">
                  <span className="font-display text-sm font-extrabold text-ink">{row.blood_group}</span>
                  <span className="text-sm text-ink-2">{row.donor_count}</span>
                </li>
              ))}
            </ul>
          ) : (
            <Callout tone="warning" className="mt-4">
              {tx("Blood-group counts are temporarily unavailable. The total above is still available.")}
            </Callout>
          )}
          </CardBody>
        </Card>

        <Card>
        <CardBody className="space-y-3 p-5">
          <CardHeader title={tx("যোগাযোগ")} />
          {org.address && (
            <p className="flex items-start gap-2 text-sm text-ink-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ink-3" aria-hidden="true" />
              {org.address}
            </p>
          )}
          {org.contact_name && (
            <p className="text-sm text-ink-2">{org.contact_name}</p>
          )}
          {org.contact_phone && (
            <a
              href={`tel:${org.contact_phone}`}
              className="flex items-center gap-2 text-sm font-semibold text-brand"
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
              {org.contact_phone}
            </a>
          )}
          {!org.address && !org.contact_name && !org.contact_phone && (
            <p className="text-sm text-ink-3">
              {tx("এই সংগঠনের জন্য এখনো কোনো যোগাযোগের তথ্য দেওয়া হয়নি।")}
            </p>
          )}
          <Link href="/organizations" className="btn-outline btn-sm mt-2 min-h-11 w-full">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {tx("সব সংগঠন")}
          </Link>
        </CardBody>
        </Card>
      </div>

      <Callout tone="info" className="mt-6">
        {tx(
          "These contact details come from the society's own records. Please do not share sensitive personal or medical information when you call.",
        )}{" "}
        <Link href="/request-blood" className="font-bold text-brand underline">
          {tx("রক্তের অনুরোধ করুন")}
        </Link>
      </Callout>
    </div>
  );
}
