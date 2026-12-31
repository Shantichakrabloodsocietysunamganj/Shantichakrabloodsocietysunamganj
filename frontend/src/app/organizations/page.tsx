import type { Metadata } from "next";
import Link from "next/link";
import { Building2, Droplet, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getLang } from "@/lib/i18n-server";
import { tr } from "@/lib/i18n";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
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
  donor_count: number;
};

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  return {
    title:
      lang === "en"
        ? "Partner Organizations | Shantichakra Blood Society Sunamganj"
        : "সহযোগী সংগঠন | শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ",
    description:
      lang === "en"
        ? "Organisations that work with us, with their own donor records kept separate."
        : "আমাদের সঙ্গে কাজ করে এমন সংগঠন, আর তাদের নিজস্ব দাতা-রেকর্ড আলাদা করে রাখা।",
    alternates: { canonical: "/organizations" },
    openGraph: {
      title:
        lang === "en"
          ? "Partner Organizations | Shantichakra Blood Society"
          : "সহযোগী সংগঠন | শান্তিচক্র ব্লাড সোসাইটি",
      url: absoluteUrl("/organizations"),
      type: "website",
    },
  };
}

export default async function OrganizationsPage() {
  const lang = await getLang();
  const tx = (text: string) => tr(text, lang);
  const supabase = await createClient();

  // `organizations` টেবিল সরাসরি পড়া হয় না — নিরাপদ RPC শুধু
  // অনুমোদিত কলাম ও সক্রিয় সংগঠন ফেরত দেয়।
  const { data, error } = await supabase.rpc("get_public_organizations");
  if (error) throw new Error("Public organizations unavailable");

  const orgs = (data ?? []) as Org[];
  const partners = orgs.filter((o) => o.type === "partner");
  const own = orgs.find((o) => o.type === "own");

  return (
    <div className="container-page py-8 sm:py-12">
      <Breadcrumbs items={[{ name: tx("হোম"), href: "/" }, { name: tx("সহযোগী সংগঠন"), href: "/organizations" }]} />

      <header className="max-w-3xl">
        <span className="eyebrow inline-flex items-center gap-1.5">
          <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
          {tx("সাইটে তালিকাভুক্ত সংগঠন")}
        </span>
        <h1 className="page-title mt-3">{tx("সহযোগী সংগঠন")}</h1>
        <p className="mt-3 text-base leading-7 text-ink-2">
          {tx(
            "সহযোগী সংগঠন ও তাদের নিজস্ব দাতা-রেকর্ড এখানে দেখানো হয়। প্রতিটি সংগঠন কেবল নিজের রেকর্ড দেখতে পায়।",
          )}
        </p>
      </header>

      {own && (
        <section className="mt-7" aria-labelledby="own-org">
          <h2 id="own-org" className="mb-3 text-sm font-bold text-ink">
            {tx("আমাদের সংগঠন")}
          </h2>
          <Card className="flex items-center gap-4 p-5">
            {own.logo_url ? (
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full">
                <SmartImage src={own.logo_url} alt="" sizes="56px" className="object-contain" />
              </div>
            ) : (
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-600 font-display text-xl font-extrabold text-white">
                {own.name.charAt(0)}
              </span>
            )}
            <div className="min-w-0">
              <p className="font-display text-lg font-bold text-ink">{own.name}</p>
              <Badge tone="success">
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                {tx("মূল সংগঠন")}
              </Badge>
            </div>
          </Card>
        </section>
      )}

      <section className="mt-7" aria-labelledby="partner-list">
        <h2 id="partner-list" className="mb-3 text-sm font-bold text-ink">
          {tx("সহযোগী তালিকা")}
        </h2>
        {partners.length === 0 ? (
          <EmptyState
            icon={<Building2 className="h-6 w-6" aria-hidden="true" />}
            tone="brand"
            title={tx("এখনো কোনো সহযোগী সংগঠন যুক্ত হয়নি।")}
            description={
              <>
                {tx("আপনার সংগঠনকে যুক্ত করতে আমাদের সঙ্গে যোগাযোগ করুন।")}{" "}
                <Link href="/contact" className="font-semibold text-brand underline">
                  {tx("যোগাযোগ")}
                </Link>
              </>
            }
          />
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {partners.map((org) => (
              <li key={org.slug}>
                <Link
                  href={`/organizations/${org.slug}`}
                  className="focus-ring flex h-full items-center gap-3 p-4 transition-colors hover:border-brand-300"
                >
                <Card variant="interactive" className="flex w-full items-center gap-3 p-4">
                  {org.logo_url ? (
                    <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full bg-surface-2 p-1">
                      <SmartImage src={org.logo_url} alt="" sizes="44px" className="object-contain" />
                    </div>
                  ) : (
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-tint font-display font-bold text-on-tint">
                      {org.name.charAt(0)}
                    </span>
                  )}
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-ink">{org.name}</span>
                    <span className="mt-0.5 flex items-center gap-1 text-xs text-ink-3">
                      <Droplet className="h-3 w-3 text-blood" aria-hidden="true" />
                      {tx("তালিকাভুক্ত দাতা-রেকর্ড")}
                    </span>
                  </span>
                  </Card>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
