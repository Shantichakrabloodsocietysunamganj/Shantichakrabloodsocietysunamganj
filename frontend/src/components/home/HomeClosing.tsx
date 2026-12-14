// হোম পেজের শেষাংশ — সাফল্যের গল্প, FAQ, সহযোগী তালিকা, নিউজলেটার ও
// শেষ CTA। app/page.tsx থেকে আলাদা করা (পেজ হিরো ও ডেটা আনে)।
import Link from "next/link";
import { HandCoins, Handshake, Search } from "lucide-react";
import Faq from "@/components/home/Faq";
import SectionHeading from "@/components/ui/SectionHeading";
import Newsletter from "@/components/Newsletter";
import PartnerStrip from "@/components/home/PartnerStrip";
import EventCard from "@/components/home/EventCard";
import { t, tr, type Lang } from "@/lib/i18n";

type Props = {
  lang: Lang;
  testimonials: any[];
  faqs: any[];
};

export default function HomeClosing({ lang, testimonials, faqs }: Props) {
  const tx = (text: string) => tr(text, lang);

  return (
    <>
      {/* Do not substitute unverifiable static names or quotes when no records are fetched. */}
      {testimonials.length > 0 && (
        <section className="border-y border-line bg-surface py-10 sm:py-14">
          <div className="container-page">
            <SectionHeading
              align="center"
              eyebrow={tx("Success stories")}
              title={tx("Experiences from our community")}
              subtitle={tx(
                "Stories are published with the consent of the people involved; patients' personal details are kept private.",
              )}
            />
            <div className="mt-6 grid gap-3 md:grid-cols-3">
              {testimonials.map((s: any, i: number) => (
                <figure
                  key={s.id ?? i}
                  className="rounded-2xl border border-line bg-surface-2 p-5"
                >
                  <div
                    className="mb-2 text-amber-500 dark:text-amber-300"
                    aria-label={`${s.rating ?? 5}/5`}
                  >
                    {"★".repeat(s.rating ?? 5)}
                  </div>
                  <blockquote className="text-ui-sm leading-relaxed text-ink-2">
                    “{tx(s.message ?? s.text)}”
                  </blockquote>
                  <figcaption className="mt-4 flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blood-600 text-ui-sm font-bold text-white">
                      {tx(s.name ?? "?").charAt(0)}
                    </span>
                    <span>
                      <span className="block text-ui-sm font-semibold text-ink">
                        {tx(s.name)}
                      </span>
                      <span className="block text-ui-xs text-ink-3">
                        {tx(s.role)}
                      </span>
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ---- FAQ ---- */}
      <section className="container-page py-10 sm:py-14">
        <SectionHeading
          align="center"
          eyebrow="FAQ"
          title={tx("Frequently asked questions")}
        />
        <div className="mt-6">
          <Faq
            items={faqs.length > 0 ? faqs : undefined}
            limit={4}
            moreHref="/faq"
          />
        </div>
      </section>

      {/* ---- সহযোগী ---- */}
      <PartnerStrip lang={lang} />

      <Newsletter />

      {/* ---- শেষ CTA ---- */}
      <section className="container-page pb-6">
        {/* প্রতিষ্ঠাতার নির্দেশ: নিচের অংশে লম্বা বাক্য নয় — এক লাইনের স্পষ্ট ডাক */}
        <div className="relative overflow-hidden rounded-2xl bg-brand-gradient px-5 py-6 text-white sm:px-10">
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
            <h2 className="text-center font-display text-ui-base font-extrabold sm:text-left sm:text-title">
              {t("home.cta.title", lang)}
            </h2>
            <div className="flex flex-col gap-2 sm:flex-row sm:shrink-0">
              <Link href="/become-donor" className="btn-white">
                <Handshake className="h-4 w-4" aria-hidden="true" />
                {t("home.cta.btn", lang)}
              </Link>
              <Link
                href="/donors"
                className="btn border border-white/35 text-white hover:bg-white/15"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                {t("hero.findDonors", lang)}
              </Link>
              {/* আগে হোমপেজে আর্থিক সহযোগিতার (/donate) কোনো পথ ছিল না —
            শুধু মোবাইল মেনুতে। এখন শেষ CTA-তেও পথ আছে। */}
              <Link
                href="/donate"
                className="btn border border-white/35 text-white hover:bg-white/15"
              >
                <HandCoins className="h-4 w-4" aria-hidden="true" />
                {tx("Support us")}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
