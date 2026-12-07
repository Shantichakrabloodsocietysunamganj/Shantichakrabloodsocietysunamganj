import Link from "next/link";
import { Ambulance, Code, Mail, MapPin, Phone } from "lucide-react";
import { site } from "@/data/site";
import type { SiteSettings } from "@/lib/settings";
import { t, tr, type Lang } from "@/lib/i18n";

export default function Footer({
  settings,
  lang,
}: {
  settings: SiteSettings;
  lang: Lang;
}) {
  const tx = (s: string) => tr(s, lang);
  const en = lang === "en";
  const phone = settings.phone || site.phone;
  const email = settings.email || site.email;
  const address = settings.address || site.address;
  const facebook = settings.facebook || site.facebook;
  const whatsapp = settings.whatsapp || site.whatsapp;

  const columns: { title: string; links: { href: string; label: string }[] }[] =
    [
      {
        title: en ? "Blood support" : "রক্ত সহায়তা",
        links: [
          {
            href: "/request-blood",
            label: en ? "Request blood" : "রক্তের অনুরোধ",
          },
          { href: "/donors", label: en ? "Find a donor" : "রক্তদাতা খুঁজুন" },
          { href: "/requests", label: en ? "Active requests" : "চলমান অনুরোধ" },
          {
            href: "/emergency",
            label: en ? "Emergency numbers" : "জরুরি নম্বর",
          },
          { href: "/track", label: en ? "Track a request" : "অনুরোধ ট্র্যাক" },
          { href: "/sos", label: en ? "SOS message" : "SOS মেসেজ" },
        ],
      },
      {
        title: en ? "For donors" : "দাতার জন্য",
        links: [
          {
            href: "/become-donor",
            label: en ? "Become a donor" : "রক্তদাতা হোন",
          },
          {
            href: "/eligibility",
            label: en ? "Check eligibility" : "যোগ্যতা যাচাই",
          },
          { href: "/guide", label: en ? "Donation guide" : "রক্তদান গাইড" },
          {
            href: "/compatibility",
            label: en ? "Compatibility" : "সামঞ্জস্যতা",
          },
          { href: "/certificate", label: en ? "Certificate" : "সনদ" },
          { href: "/volunteer", label: en ? "Volunteer" : "স্বেচ্ছাসেবক" },
        ],
      },
      {
        title: en ? "The society" : "সংগঠন",
        links: [
          { href: "/about", label: en ? "About us" : "আমাদের সম্পর্কে" },
          { href: "/impact", label: en ? "Impact" : "আমাদের অর্জন" },
          {
            href: "/transparency",
            label: en ? "Transparency" : "স্বচ্ছতা ও হিসাব",
          },
          { href: "/events", label: en ? "Events" : "কর্মসূচি" },
          { href: "/blog", label: en ? "Blog" : "ব্লগ" },
          { href: "/faq", label: en ? "FAQ" : "সাধারণ প্রশ্ন" },
          { href: "/contact", label: en ? "Contact" : "যোগাযোগ" },
        ],
      },
    ];

  return (
    <footer className="mt-16 border-t border-line bg-surface">
      <div className="container-page py-10 sm:py-12">
        <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl bg-surface ring-1 ring-line">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={settings.logo_url || "/images/logo.png"}
                  alt=""
                  className="h-full w-full object-cover"
                />
              </span>
              <div>
                <div className="font-display text-ui-base font-extrabold tracking-tight text-ink">
                  {site.shortName}
                </div>
                <div className="text-[11px] font-medium text-ink-3">
                  Shantichakra Blood Society Sunamganj
                </div>
              </div>
            </div>
            <p className="mt-3 max-w-xs text-ui-sm leading-relaxed text-ink-2">
              {tx(site.mission)}
            </p>

            <div className="mt-4 space-y-2 text-ui-sm text-ink-2">
              <a
                href={`tel:${phone}`}
                className="flex items-center gap-2 hover:text-brand-600"
              >
                <Phone
                  className="h-4 w-4 shrink-0 text-brand-600"
                  aria-hidden="true"
                />
                <span dir="ltr">{phone}</span>
              </a>
              <a
                href={`mailto:${email}`}
                className="flex items-center gap-2 break-all hover:text-brand-600"
              >
                <Mail
                  className="h-4 w-4 shrink-0 text-brand-600"
                  aria-hidden="true"
                />
                <span>{email}</span>
              </a>
              <p className="flex items-start gap-2">
                <MapPin
                  className="mt-0.5 h-4 w-4 shrink-0 text-brand-600"
                  aria-hidden="true"
                />
                <span>{tx(address)}</span>
              </p>
            </div>

            <div className="mt-4 flex gap-2">
              <a
                href={facebook}
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-ink-2 transition-colors hover:text-brand-600"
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
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-ink-2 transition-colors hover:text-success-600"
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
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-blood-600 px-3 text-ui-xs font-bold text-white"
              >
                <Ambulance className="h-4 w-4" aria-hidden="true" />
                {t("nav.emergency", lang)}
              </Link>
            </div>
          </div>

          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="text-ui-xs font-bold uppercase tracking-wide text-ink-3">
                {col.title}
              </h2>
              <ul className="mt-3 space-y-0.5">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      className="inline-flex min-h-9 items-center text-ui-sm text-ink-2 transition-colors hover:text-brand-600"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-8 flex flex-col gap-3 border-t border-line pt-5 text-ui-xs text-ink-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-center sm:text-left">
            © {new Date().getFullYear()} Shantichakra Blood Society Sunamganj (
            {site.name})। {t("footer.rights", lang)}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
            <Link href="/privacy" className="hover:text-ink">
              {en ? "Privacy" : "গোপনীয়তা"}
            </Link>
            <span aria-hidden="true">·</span>
            <Link href="/terms" className="hover:text-ink">
              {en ? "Terms" : "শর্তাবলী"}
            </Link>
            <span aria-hidden="true">·</span>
            <a
              href="https://www.rahatahmed.site/en"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-ink-2 hover:text-brand-600"
            >
              <Code className="h-3.5 w-3.5" aria-hidden="true" /> Rahat Ahmed
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
