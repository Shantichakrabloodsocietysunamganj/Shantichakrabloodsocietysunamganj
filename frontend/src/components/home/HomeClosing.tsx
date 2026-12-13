// হোম পেজের শেষাংশ — FAQ, সহযোগী তালিকা ও নিউজলেটার।
// পুনরাবৃত্ত শেষ CTA সরানো হয়েছে; প্রধান কাজের CTA উপরে আছে।
import Faq from "@/components/home/Faq";
import SectionHeading from "@/components/ui/SectionHeading";
import Newsletter from "@/components/Newsletter";
import PartnerStrip from "@/components/home/PartnerStrip";
import EventCard from "@/components/home/EventCard";
import { tr, type Lang } from "@/lib/i18n";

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
          subtitle={tx("Published stories are not independently verified for source, consent, or patient outcomes.")}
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
      <Faq items={faqs.length > 0 ? faqs : undefined} />
    </div>
  </section>

  {/* ---- সহযোগী ---- */}
  <PartnerStrip lang={lang} />

  <Newsletter />

    </>
  );
}
