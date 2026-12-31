import Link from "next/link";
import { Ambulance, Code, Mail, MapPin, Phone } from "lucide-react";
import { site } from "@/data/site";
import { SmartImage } from "@/components/ui/SmartImage";
import type { SiteSettings } from "@/lib/settings";
import { t, tr, type Lang, trFor } from "@/lib/i18n";

/**
 * ফুটার — প্রতিষ্ঠাতার নির্দেশ (২০২৬-১২-১২): "নিচের লেখাগুলো হুক্কা-লম্বা
 * নয়, এক লাইনে সাজানো।"
 *
 * আগে ছিল তিনটা কলামে ২০টি লিংক, উপরে পাঁচ লাইনের মিশন-বাক্য, ঠিকানা,
 * যোগাযোগ — সব মিলিয়ে ছোট ফোনে স্ক্রিনের পুরো দুই পাতা। এখন:
 *   • উপরে এক সারি: লোগো, নাম, ফোন, ইমেইল, ইমার্জেন্সি বাটন
 *   • তার নিচে লিংক — এক লাইনে গুটিয়ে যায়, দরকারে ভাঙে
 *   • একেবারে নিচে এক সারি: কপিরাইট, গোপনীয়তা, শর্তাবলী, নির্মাতা
 * মিশন-বাক্য ফুটার থেকে বাদ (সেটা /about-এ পুরোটা আছে)।
 */
export default function Footer({
  settings,
  lang,
  className = "",
}: {
  settings: SiteSettings;
  lang: Lang;
  className?: string;
}) {
  const ti = (text: string) => trFor("components/Footer", text, lang);
  const phone = settings.phone || site.phone;
  const email = settings.email || site.email;
  const address = settings.address || site.address;
  const facebook = settings.facebook || site.facebook;
  const whatsapp = settings.whatsapp || site.whatsapp;

  /** সব লিংক এক লাইনে — বিষয় অনুযায়ী সাজানো, কোনো কলাম-শিরোনাম নেই। */
  const links: { href: string; label: string }[] = [
    { href: "/services", label: ti("সব সেবা") },
    { href: "/request-blood", label: ti("Request blood") },
    { href: "/donors", label: ti("Find a donor") },
    { href: "/campaigns", label: ti("ক্যাম্পেইন") },
    { href: "/donors-roster", label: ti("দাতা-তালিকা") },
    { href: "/requests", label: ti("রক্তপ্রার্থী") },
    { href: "/emergency", label: ti("Emergency numbers") },
    { href: "/become-donor", label: ti("Become a donor") },
    { href: "/eligibility", label: ti("Check eligibility") },
    { href: "/compatibility", label: ti("Compatibility") },
    { href: "/guide", label: ti("Donation guide") },
    { href: "/certificate", label: ti("Certificate") },
    { href: "/volunteer", label: ti("Volunteer") },
    { href: "/about", label: ti("About us") },
    { href: "/#committee", label: t("nav.committee", lang) },
    { href: "/impact", label: ti("Impact") },
    { href: "/transparency", label: ti("Transparency") },
    { href: "/events", label: ti("Events") },
    { href: "/blog", label: ti("Blog") },
    { href: "/faq", label: ti("FAQ") },
    { href: "/contact", label: ti("Contact") },
    { href: "/donate", label: ti("Support us") },
  ];

  return (
    <footer className={`mt-16 border-t border-line bg-surface ${className}`}>
      <div className="container-page py-6">
        {/* ---- এক সারি: পরিচয় + যোগাযোগ ---- */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link href="/" className="flex items-center gap-2">
            <span className="relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-lg bg-surface ring-1 ring-line">
              <SmartImage
                src={settings.logo_url || "/images/logo.png"}
                alt=""
                sizes="32px"
                className="h-full w-full object-contain"
              />
            </span>
            <span className="font-display text-ui-sm font-bold tracking-tight text-ink">
              {site.shortName}
            </span>
          </Link>

          <span
            className="hidden h-4 w-px bg-line sm:block"
            aria-hidden="true"
          />

          <a
            href={`tel:${phone}`}
            className="inline-flex items-center gap-1.5 text-ui-sm text-ink-2 hover:text-brand"
          >
            <Phone
              className="h-3.5 w-3.5 shrink-0 text-brand"
              aria-hidden="true"
            />
            <span dir="ltr">{phone}</span>
          </a>

          <a
            href={`mailto:${email}`}
            className="inline-flex items-center gap-1.5 text-ui-sm text-ink-2 hover:text-brand"
          >
            <Mail
              className="h-3.5 w-3.5 shrink-0 text-brand"
              aria-hidden="true"
            />
            <span className="break-all">{email}</span>
          </a>

          <span className="inline-flex items-center gap-1.5 text-ui-sm text-ink-2">
            <MapPin
              className="h-3.5 w-3.5 shrink-0 text-brand"
              aria-hidden="true"
            />
            {ti(address)}
          </span>

          <div className="ml-auto flex items-center gap-1.5">
            <a
              href={facebook}
              target="_blank"
              rel="noreferrer"
              aria-label="Facebook"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface text-ink-2 hover:text-brand"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12z" />
              </svg>
            </a>
            <a
              href={whatsapp}
              target="_blank"
              rel="noreferrer"
              aria-label="WhatsApp"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface text-ink-2 hover:text-success"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M.057 24l1.687-6.163a11.867 11.867 0 0 1-1.587-5.945C.16 5.335 5.495 0 12.05 0a11.82 11.82 0 0 1 8.413 3.488 11.82 11.82 0 0 1 3.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 0 1-5.688-1.448L.057 24z" />
              </svg>
            </a>
            <Link
              href="/emergency"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blood-600 px-3 text-ui-xs font-bold text-white"
            >
              <Ambulance className="h-3.5 w-3.5" aria-hidden="true" />
              {t("nav.emergency", lang)}
            </Link>
          </div>
        </div>

        {/* ---- লিংক: এক লাইনে গুটিয়ে যায়, ছোট স্ক্রিনে ভেঙে যায় ---- */}
        <nav
          aria-label={ti("সাইটের লিংক")}
          className="mt-4 border-t border-line pt-4"
        >
          <ul className="flex flex-wrap gap-x-4 gap-y-1.5">
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className="inline-flex text-ui-sm text-ink-2 transition-colors hover:text-brand"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* ---- এক সারি: কপিরাইট ও নীতি ---- */}
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-ui-xs text-ink-3">
          <p>
            © {new Date().getFullYear()} Shantichakra Blood Society Sunamganj।{" "}
            {t("footer.rights", lang)}
          </p>
          <span
            className="hidden h-3 w-px bg-line sm:block"
            aria-hidden="true"
          />
          <Link href="/privacy" className="hover:text-ink">
            {ti("Privacy")}
          </Link>
          <span aria-hidden="true">·</span>
          <Link href="/terms" className="hover:text-ink">
            {ti("Terms")}
          </Link>
          <span aria-hidden="true">·</span>
          <a
            href="https://www.rahatahmed.site/en"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-ink-2 hover:text-brand"
          >
            <Code className="h-3 w-3" aria-hidden="true" />
            Rahat Ahmed
          </a>
        </div>
      </div>
    </footer>
  );
}
