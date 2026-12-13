import Link from "next/link";
import { Ambulance, Code, Mail, MapPin, Phone } from "lucide-react";
import { site } from "@/data/site";
import type { SiteSettings } from "@/lib/settings";
import { t, tr, type Lang, trFor } from "@/lib/i18n";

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
  const en = lang === "en";
  const phone = settings.phone || site.phone;
  const email = settings.email || site.email;
  const address = settings.address || site.address;
  const facebook = settings.facebook || site.facebook;
  const whatsapp = settings.whatsapp || site.whatsapp;

  const columns: { title: string; links: { href: string; label: string }[] }[] =
    [
      {
        title: ti("Blood support"),
        links: [
          {
            href: "/request-blood",
            label: ti("Request blood"),
          },
          { href: "/donors", label: ti("Find a donor") },
          { href: "/requests", label: ti("Active requests") },
          { href: "/campaigns", label: ti("Blood campaigns & donor list") },
          {
            href: "/emergency",
            label: ti("Emergency numbers"),
          },
          { href: "/track", label: ti("Track a request") },
          { href: "/sos", label: ti("SOS message") },
        ],
      },
      {
        title: ti("For donors"),
        links: [
          {
            href: "/become-donor",
            label: ti("Become a donor"),
          },
          {
            href: "/eligibility",
            label: ti("Check eligibility"),
          },
          { href: "/guide", label: ti("Donation guide") },
          {
            href: "/compatibility",
            label: ti("Compatibility"),
          },
          { href: "/certificate", label: ti("Certificate") },
          { href: "/volunteer", label: ti("Volunteer") },
        ],
      },
      {
        title: ti("The society"),
        links: [
          { href: "/about", label: ti("About us") },
          { href: "/impact", label: ti("Impact") },
          {
            href: "/transparency",
            label: ti("Transparency"),
          },
          { href: "/events", label: ti("Events") },
          { href: "/blog", label: ti("Blog") },
          { href: "/faq", label: ti("FAQ") },
          { href: "/contact", label: ti("Contact") },
        ],
      },
    ];

  return (
    <footer className={`mt-16 border-t border-line bg-surface ${className}`}>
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
                  className="h-full w-full object-contain"
                />
              </span>
              <div>
                <div className="font-display text-ui-base font-bold tracking-tight text-ink">
                  {site.shortName}
                </div>
                <div className="text-xs font-medium text-ink-3">
                  Shantichakra Blood Society Sunamganj
                </div>
              </div>
            </div>
            <p className="mt-3 max-w-xs text-ui-sm leading-relaxed text-ink-2">
              {ti(site.mission)}
            </p>

            <div className="mt-4 space-y-2 text-ui-sm text-ink-2">
              <a
                href={`tel:${phone}`}
                className="flex items-center gap-2 hover:text-brand"
              >
                <Phone
                  className="h-4 w-4 shrink-0 text-brand"
                  aria-hidden="true"
                />
                <span dir="ltr">{phone}</span>
              </a>
              <a
                href={`mailto:${email}`}
                className="flex items-center gap-2 break-all hover:text-brand"
              >
                <Mail
                  className="h-4 w-4 shrink-0 text-brand"
                  aria-hidden="true"
                />
                <span>{email}</span>
              </a>
              <p className="flex items-start gap-2">
                <MapPin
                  className="mt-0.5 h-4 w-4 shrink-0 text-brand"
                  aria-hidden="true"
                />
                <span>{ti(address)}</span>
              </p>
            </div>

            <div className="mt-4 flex gap-2">
              <a
                href={facebook}
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-ink-2 transition-colors hover:text-brand"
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
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-ink-2 transition-colors hover:text-success"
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
                      className="inline-flex min-h-9 items-center text-ui-sm text-ink-2 transition-colors hover:text-brand"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-8 flex flex-col gap-4 border-t border-line pt-5 text-ui-xs leading-6 text-ink-3 sm:flex-row sm:items-start sm:justify-between">
          <p className="max-w-2xl text-center sm:text-left">
            © {new Date().getFullYear()} Shantichakra Blood Society Sunamganj (
            {site.name})। {t("footer.rights", lang)}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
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
              <Code className="h-3.5 w-3.5" aria-hidden="true" /> Rahat Ahmed
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
