"use client";

import { useSubmissionLock } from "@/lib/useSubmissionLock";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { site } from "@/data/site";
import { t, tr } from "@/lib/i18n";
import { dbErrorMessage } from "@/lib/dbError";
import { useLang } from "@/lib/useLang";
import { contactSchema, zodErrors } from "@/lib/validation";
import ServiceIcon from "@/components/ui/ServiceIcon";

export default function ContactPage() {
  const supabase = createClient();
  const lang = useLang();
  const en = lang === "en";
  const tx = (v: string) => tr(v, lang);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    message: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const submission = useSubmissionLock();
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setServerError(null);
    const parsed = contactSchema.safeParse(form);
    if (!parsed.success) {
      setErrors(zodErrors(parsed.error));
      return;
    }
    if (!submission.acquire()) return;
    setSubmitting(true);
    try {
      const { error } = await supabase.from("contacts").insert({
        name: parsed.data.name,
        email: parsed.data.email || null,
        phone: parsed.data.phone || null,
        message: parsed.data.message,
      });
      if (error) throw error;
      setDone(true);
    } catch (e: unknown) {
      setServerError(dbErrorMessage(e as { code?: string; message?: string }, lang));
    } finally {
      submission.release();
      setSubmitting(false);
    }
  };

  return (
    <div className="container-page py-12">
      <div className="mx-auto max-w-2xl text-center">
        <span className="eyebrow">{tx("Get in touch")}</span>
        <h1 className="page-title mt-3">
          {t("nav.contact", lang)}
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-ink-2">
          {tx("Questions, suggestions or partnership? Reach out.")}
        </p>
        <p role="note" className="mx-auto mt-3 max-w-xl rounded-xl bg-surface-2 px-4 py-3 text-sm leading-relaxed text-ink-3">
          {tx("These phone, email and address details come from the society's own list. Please do not send sensitive personal or medical information.")}
        </p>
      </div>

      <div className="mx-auto mt-10 grid max-w-4xl gap-8 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-2">
          <InfoCard icon="Phone" title={tx("Phone")} value={site.phone} />
          <InfoCard icon="Mail" title={tx("Email")} value={site.email} />
          <InfoCard icon="MapPin" title={tx("Address")} value={tx(site.address)} />
          <a
            href={site.facebook}
            target="_blank"
            rel="noreferrer"
            className="card flex items-center gap-4 p-5 transition hover:border-brand-200 hover:bg-tint"
          >
            <ServiceIcon name="Share2" className="h-5 w-5 text-brand" />
            <div>
              <p className="font-medium text-ink">Facebook</p>
              <p className="text-sm text-brand">{tx("আমাদের পেজ দেখুন →")}</p>
            </div>
          </a>
        </div>

        <div className="lg:col-span-3">
          {done ? (
            <div className="card p-10 text-center">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-success-50 dark:bg-success-950 text-3xl">
                ✓
              </div>
              <h2 className="text-xl font-bold text-ink">{tx("Thank you!")}</h2>
              <p className="mt-1 text-ink-2">
                {tx("The website accepted your message; a reply is not guaranteed.")}
              </p>
            </div>
          ) : (
            <form onSubmit={submit} className="card p-6 sm:p-8">
              {serverError && (
                <div className="mb-5 rounded-xl bg-tint p-3 text-sm font-medium text-on-tint">
                  {serverError}
                </div>
              )}
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-name" className="label">{tx("Name *")}</label>
                  <input
                  id="contact-name"
                    className="input"
                    value={form.name}
                    onChange={(e) => set("name", e.target.value)}
                  />
                  {errors.name && (
                    <p className="mt-1 text-xs font-medium text-brand">
                      {tx("Required")}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="contact-phone" className="label">{tx("Phone")}</label>
                  <input
                  id="contact-phone"
                    className="input"
                    value={form.phone}
                    onChange={(e) => set("phone", e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="contact-email" className="label">{tx("Email")}</label>
                  <input
                  id="contact-email"
                    className="input"
                    value={form.email}
                    onChange={(e) => set("email", e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="contact-message" className="label">{tx("Message *")}</label>
                  <textarea
                  id="contact-message"
                    className="input min-h-28"
                    value={form.message}
                    onChange={(e) => set("message", e.target.value)}
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="btn-primary mt-6 w-full sm:w-auto"
              >
                {submitting ? tx("Sending…") : tx("Send Message")}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

function InfoCard({
  icon,
  title,
  value,
}: {
  icon: string;
  title: string;
  value: string;
}) {
  return (
    <div className="card flex items-start gap-4 p-5">
      <ServiceIcon name={icon} className="h-5 w-5 text-brand" />
      <div>
        <p className="text-sm font-medium text-ink-3">{title}</p>
        <p className="font-semibold text-ink">{value}</p>
      </div>
    </div>
  );
}
