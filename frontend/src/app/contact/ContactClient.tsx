"use client";

import { useSubmissionLock } from "@/lib/useSubmissionLock";

import { useMemo, useState } from "react";
import { site } from "@/data/site";
import { t, tr } from "@/lib/i18n";
import { dbErrorMessage } from "@/lib/dbError";
import { useLang } from "@/lib/useLang";
import ServiceIcon from "@/components/ui/ServiceIcon";
import { Card, CardBody } from "@/components/ui/Card";
import { Callout } from "@/components/ui/Callout";
import { FormField } from "@/components/ui/FormField";

export default function ContactPage() {
  // Supabase ক্লায়েন্ট শুধু সাবমিটের সময়ই লোড হয় — প্রথম পেইন্ট হালকা থাকে।
  const getClient = useMemo(
    () => async () => {
      const { createClient } = await import("@/lib/supabase/client");
      return createClient();
    },
    [],
  );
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
    // যাচাইয়ের স্কিমা ও zod শুধু সাবমিটের সময় লোড হয় — প্রথম বান্ডলে থাকে না।
    const { contactSchema, zodErrors } = await import("@/lib/validation");
    const parsed = contactSchema.safeParse(form);
    if (!parsed.success) {
      setErrors(zodErrors(parsed.error));
      return;
    }
    if (!submission.acquire()) return;
    setSubmitting(true);
    try {
      const supabase = await getClient();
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
        <div className="mx-auto mt-3 max-w-xl">
          <Callout tone="info">
            {tx("These phone, email and address details come from the society's own list. Please do not send sensitive personal or medical information.")}
          </Callout>
        </div>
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
            className="flex items-center gap-4 transition hover:border-brand-200 hover:bg-tint"
          >
            <Card variant="interactive" className="flex w-full items-center gap-4 p-5">
            <ServiceIcon name="Share2" className="h-5 w-5 text-brand" />
            <div>
              <p className="font-medium text-ink">Facebook</p>
              <p className="text-sm text-brand">{tx("আমাদের পেজ দেখুন →")}</p>
            </div>
            </Card>
          </a>
        </div>

        <div className="lg:col-span-3">
          {done ? (
            <Card className="p-10 text-center">
              <CardBody>
                <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-success-50 dark:bg-success-950 text-3xl">
                  ✓
                </div>
                <h2 className="text-xl font-bold text-ink">{tx("Thank you!")}</h2>
                <p className="mt-1 text-ink-2">
                  {tx("The website accepted your message; a reply is not guaranteed.")}
                </p>
              </CardBody>
            </Card>
          ) : (
            <Card>
            <CardBody>
            <form onSubmit={submit} className="p-0">
              {serverError && (
                <Callout tone="blood" className="mb-5">
                  {serverError}
                </Callout>
              )}
              <div className="grid gap-5 sm:grid-cols-2">
                <FormField
                  label={tx("Name *")}
                  htmlFor="contact-name"
                  required
                  error={errors.name ? tx("Required") : undefined}
                >
                  <input
                    id="contact-name"
                    className="input"
                    value={form.name}
                    onChange={(e) => set("name", e.target.value)}
                  />
                </FormField>
                <FormField
                  label={tx("Phone")}
                  htmlFor="contact-phone"
                >
                  <input
                    id="contact-phone"
                    className="input"
                    value={form.phone}
                    onChange={(e) => set("phone", e.target.value)}
                  />
                </FormField>
                <FormField
                  label={tx("Email")}
                  htmlFor="contact-email"
                  className="sm:col-span-2"
                >
                  <input
                    id="contact-email"
                    className="input"
                    value={form.email}
                    onChange={(e) => set("email", e.target.value)}
                  />
                </FormField>
                <FormField
                  label={tx("Message *")}
                  htmlFor="contact-message"
                  required
                  className="sm:col-span-2"
                >
                  <textarea
                    id="contact-message"
                    className="input min-h-28"
                    value={form.message}
                    onChange={(e) => set("message", e.target.value)}
                  />
                </FormField>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="btn-primary mt-6 w-full sm:w-auto"
              >
                {submitting ? tx("Sending…") : tx("Send Message")}
              </button>
            </form>
            </CardBody>
            </Card>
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
    <Card className="flex items-start gap-4 p-5">
      <ServiceIcon name={icon} className="h-5 w-5 text-brand" />
      <div>
        <p className="text-sm font-medium text-ink-3">{title}</p>
        <p className="font-semibold text-ink">{value}</p>
      </div>
    </Card>
  );
}
