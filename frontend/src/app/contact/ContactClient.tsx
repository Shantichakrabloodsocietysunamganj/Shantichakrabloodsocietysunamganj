"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { site } from "@/data/site";
import { t, tr } from "@/lib/i18n";
import { useLang } from "@/lib/useLang";
import { contactSchema, zodErrors } from "@/lib/validation";

export default function ContactPage() {
  const supabase = createClient();
  const lang = useLang();
  const en = lang === "en";
  const tx = (v: string) => tr(v, lang);
  const [form, setForm] = useState({ name: "", email: "", phone: "", message: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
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
      setServerError(e instanceof Error ? e.message : "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container-page py-12">
      <div className="mx-auto max-w-2xl text-center">
        <span className="eyebrow">{en ? "Get in touch" : "যোগাযোগ"}</span>
        <h1 className="page-title mt-3">{en ? "Contact Us" : t("nav.contact", lang)}</h1>
        <p className="mx-auto mt-4 max-w-xl text-ink-2">
          {en
            ? "Questions, suggestions or partnership? Reach out."
            : "প্রশ্ন, পরামর্শ বা সহযোগিতার জন্য যোগাযোগ করুন।"}
        </p>
      </div>

      <div className="mx-auto mt-10 grid max-w-4xl gap-8 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-2">
          <InfoCard icon="📞" title={en ? "Phone" : "ফোন"} value={site.phone} />
          <InfoCard icon="✉️" title={en ? "Email" : "ইমেইল"} value={site.email} />
          <InfoCard icon="📍" title={en ? "Address" : "ঠিকানা"} value={tx(site.address)} />
          <a
            href={site.facebook}
            target="_blank"
            rel="noreferrer"
            className="card flex items-center gap-4 p-5 transition hover:border-brand-200 hover:bg-tint"
          >
            <span className="text-2xl">📘</span>
            <div>
              <p className="font-medium text-ink">Facebook</p>
              <p className="text-sm text-brand-600">
                {en ? "Visit our page →" : "আমাদের পেজে লাইক দিন →"}
              </p>
            </div>
          </a>
        </div>

        <div className="lg:col-span-3">
          {done ? (
            <div className="card p-10 text-center">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-3xl">
                ✓
              </div>
              <h2 className="text-xl font-bold text-ink">{en ? "Thank you!" : "ধন্যবাদ!"}</h2>
              <p className="mt-1 text-ink-2">
                {en
                  ? "Your message has been received."
                  : "আপনার বার্তা পেয়েছি। শীঘ্রই যোগাযোগ করব।"}
              </p>
            </div>
          ) : (
            <form onSubmit={submit} className="card p-6 sm:p-8">
              {serverError && (
                <div className="mb-5 rounded-xl bg-tint p-3 text-sm font-medium text-brand-700">
                  ⚠️ {serverError}
                </div>
              )}
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="label">{en ? "Name *" : "নাম *"}</label>
                  <input
                    className="input"
                    value={form.name}
                    onChange={(e) => set("name", e.target.value)}
                  />
                  {errors.name && (
                    <p className="mt-1 text-xs font-medium text-brand-600">
                      {en ? "Required" : "দিন"}
                    </p>
                  )}
                </div>
                <div>
                  <label className="label">{en ? "Phone" : "ফোন"}</label>
                  <input
                    className="input"
                    value={form.phone}
                    onChange={(e) => set("phone", e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label">{en ? "Email" : "ইমেইল"}</label>
                  <input
                    className="input"
                    value={form.email}
                    onChange={(e) => set("email", e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label">{en ? "Message *" : "বার্তা *"}</label>
                  <textarea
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
                {submitting
                  ? en
                    ? "Sending…"
                    : "পাঠানো হচ্ছে…"
                  : en
                    ? "Send Message"
                    : "বার্তা পাঠান"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

function InfoCard({ icon, title, value }: { icon: string; title: string; value: string }) {
  return (
    <div className="card flex items-start gap-4 p-5">
      <span className="text-2xl">{icon}</span>
      <div>
        <p className="text-sm font-medium text-ink-3">{title}</p>
        <p className="font-semibold text-ink">{value}</p>
      </div>
    </div>
  );
}
