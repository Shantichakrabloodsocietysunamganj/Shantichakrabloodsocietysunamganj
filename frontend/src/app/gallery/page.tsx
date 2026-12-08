import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import SectionHeading from "@/components/ui/SectionHeading";
import GalleryGrid from "@/components/GalleryGrid";
import BreadcrumbJsonLd from "@/components/seo/BreadcrumbJsonLd";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { absoluteUrl } from "@/lib/site-url";
import { Image as ImageIcon } from "lucide-react";

export const metadata: Metadata = {
  title: "ছবির গ্যালারি (Photo Gallery)",
  description:
    "Photo gallery of blood donation camps, awareness programs and community events of Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ).",
  alternates: { canonical: "/gallery" },
  openGraph: {
    title:
      "ছবির গ্যালারি (Photo Gallery) | Shantichakra Blood Society Sunamganj",
    description:
      "Photo gallery of blood donation camps, awareness programs and community events of Shantichakra Blood Society Sunamganj (শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ).",
    url: absoluteUrl("/gallery"),
    type: "website",
  },
};

export default async function GalleryPage() {
  const lang = await getLang();
  const tx = (s: string) => tr(s, lang);
  const supabase = await createClient();
  let images: any[] = [];
  let ok = false;
  try {
    const { data, error } = await supabase
      .from("gallery")
      .select("*")
      .order("created_at", { ascending: false });
    if (!error) {
      images = data ?? [];
      ok = true;
    }
  } catch {}

  return (
    <div className="container-page py-12">
      <BreadcrumbJsonLd
        items={[
          { name: tx("হোম"), url: absoluteUrl("/") },
          { name: tx("গ্যালারি"), url: absoluteUrl("/gallery") },
        ]}
      />
      <SectionHeading
        eyebrow={tx("গ্যালারি")}
        title={tx("আমাদের মুহূর্তগুলো")}
        subtitle={tx("রক্তদান শিবির, কর্মসূচি ও সমিতির কার্যক্রমের ছবি।")}
      />

      <div className="mt-10">
        {!ok ? (
          <p className="text-center text-sm text-ink-3">
            {tx("গ্যালারি লোড করা যায়নি।")}
          </p>
        ) : images.length === 0 ? (
          <div className="card p-12 text-center">
            <ImageIcon className="mx-auto mb-3 h-10 w-10 text-ink-3" aria-hidden />
            <p className="mt-2 font-medium text-ink">
              {tx("এখনো কোনো ছবি যোগ করা হয়নি")}
            </p>
            <p className="mt-1 text-sm text-ink-2">
              {tx("অ্যাডমিন ড্যাশবোর্ড থেকে ছবি যোগ করা হবে।")}
            </p>
          </div>
        ) : (
          <GalleryGrid images={images} />
        )}
      </div>
    </div>
  );
}
