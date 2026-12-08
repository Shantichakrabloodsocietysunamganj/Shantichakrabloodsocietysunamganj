// হোম পেজের সহযোগী সংগঠনের স্ট্রিপ। নিজেই Supabase থেকে লোগো আনে।
import { Handshake } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { type Lang, trFor } from "@/lib/i18n";

export default async function PartnerStrip({ lang }: { lang: Lang }) {
  const tx = (text: string) => trFor("app/page", text, lang);
  const supabase = await createClient();
  const { data } = await supabase
    .from("partners")
    .select("name, logo_url")
    .order("order", { ascending: true })
    .limit(8);
  const partners = (data ?? []) as Array<{
    name: string;
    logo_url: string | null;
  }>;
  if (partners.length === 0) return null;

  return (
    <section className="border-y border-line bg-surface">
      <div className="container-page py-7">
        <p className="text-center text-ui-xs font-bold uppercase tracking-wide text-ink-3">
          {tx("আমাদের সহযোগী")}
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
          {partners.map((p, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-2 text-ui-sm font-semibold text-ink-2"
            >
              {p.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={p.logo_url}
                  alt=""
                  loading="lazy"
                  className="h-7 w-7 rounded object-contain opacity-80"
                />
              ) : (
                <Handshake
                  className="h-5 w-5 text-ink-3"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              )}
              {p.name}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
