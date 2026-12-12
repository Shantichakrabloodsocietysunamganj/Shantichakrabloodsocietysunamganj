import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Droplet, MapPin, Phone } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getLang } from "@/lib/i18n-server";
import { tr } from "@/lib/i18n";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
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
  const { data } = await supabase.rpc("get_public_organizations");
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
  if (!org) return { title: "সংগঠন পাওয়া যায়নি" };
  return {
    title: `${org.name} | শান্তিচক্র ব্লাড সোসাইটি`,
    description: `${org.name} — শান্তিচক্র ব্লাড সোসাইটি, সুনামগঞ্জের সহযোগী সংগঠন।`,
    alternates: { canonical: `/organizations/${org.slug}` },
    openGraph: {
      title: org.name,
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
  const supabase = await createClient();

  // গ্রুপভিত্তিক সংখ্যা — এই সংগঠনের নিজের দাতা তালিকা থেকেই।
  // কোনো নাম বা ফোন নয়; শুধু aggregate।
  const { data: groupRows } = await supabase
    .from("donors")
    .select("blood_group")
    .eq("org_id", org.id)
    .eq("approved", true)
    .is("deleted_at", null);

  const counts = new Map<string, number>();
  for (const row of (groupRows ?? []) as { blood_group: string }[]) {
    counts.set(row.blood_group, (counts.get(row.blood_group) ?? 0) + 1);
  }
  const totalDonors = Array.from(counts.values()).reduce((a, b) => a + b, 0);
  const ordered = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);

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
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={org.logo_url}
            alt=""
            className="h-16 w-16 rounded-2xl bg-surface-2 object-contain p-1"
          />
        ) : (
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-600 font-display text-2xl font-extrabold text-white">
            {org.name.charAt(0)}
          </span>
        )}
        <div className="min-w-0">
          <h1 className="page-title">{org.name}</h1>
          <p className="mt-1 text-sm text-ink-2">
            {org.type === "own" ? tx("মূল সংগঠন") : tx("সহযোগী সংগঠন")}
          </p>
        </div>
      </header>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <section className="card p-5 lg:col-span-2" aria-labelledby="org-donors">
          <h2 id="org-donors" className="flex items-center gap-2 text-sm font-bold text-ink">
            <Droplet className="h-4 w-4 text-blood" aria-hidden="true" />
            {tx("দাতা-রেকর্ডের সংখ্যা")}
          </h2>
          {totalDonors === 0 ? (
            <p className="mt-4 text-sm text-ink-2">
              {tx("এই সংগঠনের সারাংশে বর্তমানে কোনো দাতা-রেকর্ড নেই।")}
            </p>
          ) : (
            <>
              <p className="mt-1 text-xs text-ink-3">
                {tx("মোট")}{" "}
                <span className="font-bold text-ink">{totalDonors}</span>{" "}
                {tx("দাতা-রেকর্ড — এই পৃষ্ঠায় শুধু সমষ্টিগত সংখ্যা দেখানো হয়; চালু সাইটের query ও privacy filter স্বাধীনভাবে যাচাই করা হয়নি।")}
              </p>
              <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {ordered.map(([group, count]) => (
                  <li
                    key={group}
                    className="flex items-center justify-between rounded-xl border border-line px-3 py-2"
                  >
                    <span className="font-display text-sm font-extrabold text-ink">{group}</span>
                    <span className="text-sm text-ink-2">{count}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <aside className="card space-y-3 p-5">
          <h2 className="text-sm font-bold text-ink">{tx("যোগাযোগ")}</h2>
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
        </aside>
      </div>

      <p className="mt-6 rounded-xl bg-tint/60 p-4 text-xs leading-relaxed text-ink-2">
        {tx(
          "Contact details shown on this page come from the site's records and have not been independently verified. Contact availability or response is not guaranteed; avoid sharing sensitive personal or medical information.",
        )}{" "}
        <Link href="/request-blood" className="font-bold text-brand underline">
          {tx("রক্তের অনুরোধ করুন")}
        </Link>
      </p>
    </div>
  );
}
