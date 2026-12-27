"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import CopyButton from "@/components/CopyButton";
import { BLOOD_GROUPS, DISTRICTS, upazilasOf } from "@/data/constants";
import {
  buildSosMessage,
  facebookShareUrl,
  smsShareUrl,
  whatsappShareUrl,
} from "@/lib/sos";
import { useTr } from "@/lib/useLang";
import { SOS_DEFAULT_DISTRICT, type SosInitialValues } from "@/lib/sosPrefill";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Callout } from "@/components/ui/Callout";
import { FormField } from "@/components/ui/FormField";
import Reveal from "@/components/Reveal";

export default function SosClient({ initial }: { initial?: SosInitialValues }) {
  const { t: tx, lang, en } = useTr();
  const [form, setForm] = useState({
    patientName: initial?.patientName ?? "",
    bloodGroup: initial?.bloodGroup ?? "",
    units: initial?.units ?? "1",
    hospital: initial?.hospital ?? "",
    district: initial?.district || SOS_DEFAULT_DISTRICT,
    upazila: initial?.upazila ?? "",
    neededDate: initial?.neededDate ?? "",
    contactPhone: "",
    extra: "",
  });
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const message = useMemo(
    () =>
      buildSosMessage(
        {
          patientName: form.patientName,
          bloodGroup: form.bloodGroup,
          units: form.units,
          hospital: form.hospital,
          district: form.district,
          upazila: form.upazila,
          neededDate: form.neededDate,
          contactPhone: form.contactPhone,
          extra: form.extra,
        },
        lang,
      ),
    [form, lang],
  );

  const requestHref = `/request-blood${form.bloodGroup ? `?group=${encodeURIComponent(form.bloodGroup)}` : ""}${
    form.district
      ? `${form.bloodGroup ? "&" : "?"}district=${encodeURIComponent(form.district)}`
      : ""
  }${form.hospital ? `&hospital=${encodeURIComponent(form.hospital)}` : ""}`;

  return (
    <div className="container-page py-12">
      <header className="mx-auto max-w-2xl text-center">
        <span className="eyebrow">{tx("SOS শেয়ার মেসেজ")}</span>
        <h1 className="page-title mt-3">
          {tx("এক ক্লিকে WhatsApp, SMS ও Facebook-এ পাঠান")}
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-ink-2">
          {tx(
            "তথ্য দিন — নিচে প্রস্তুত বার্তা তৈরি হবে। ফোন নম্বর শুধু আপনি দিলেই বার্তায় যাবে।",
          )}
        </p>
        {initial && (
          <div className="mx-auto mt-4 max-w-xl">
            <Callout tone="brand">
              {tx("অনুরোধের তথ্য আগেই বসানো হয়েছে — যা দরকার বদলে নিন। ফোন নম্বর আপনাকে দিতে হবে।")}
            </Callout>
          </div>
        )}
      </header>

      <div className="mx-auto mt-10 grid min-w-0 max-w-5xl gap-6 lg:grid-cols-2">
        <Reveal>
        <Card
          as="form"
          className="min-w-0 space-y-4 p-6"
          onSubmit={(e) => e.preventDefault()}
        >
          <Field name="patientName" label={tx("Patient name")}>
            <input
              className="input"
              value={form.patientName}
              onChange={(e) => set("patientName", e.target.value)}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field name="bloodGroup" label={tx("Blood group")}>
              <select
                className="input"
                value={form.bloodGroup}
                onChange={(e) => set("bloodGroup", e.target.value)}
              >
                <option value="">{tx("Select")}</option>
                {BLOOD_GROUPS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </Field>
            <Field name="units" label={tx("Units")}>
              <input
                type="number"
                min={1}
                max={10}
                className="input"
                value={form.units}
                onChange={(e) => set("units", e.target.value)}
              />
            </Field>
          </div>
          <Field name="hospital" label={tx("Hospital")}>
            <input
              className="input"
              value={form.hospital}
              onChange={(e) => set("hospital", e.target.value)}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field name="district" label={tx("District")}>
              <select
                className="input"
                value={form.district}
                onChange={(e) => {
                  set("district", e.target.value);
                  set("upazila", "");
                }}
              >
                {DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {tx(d)}
                  </option>
                ))}
              </select>
            </Field>
            <Field name="upazila" label={tx("Upazila")}>
              <select
                className="input"
                value={form.upazila}
                onChange={(e) => set("upazila", e.target.value)}
              >
                <option value="">{tx("Select")}</option>
                {upazilasOf(form.district).map((u) => (
                  <option key={u} value={u}>
                    {tx(u)}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field name="neededBy" label={tx("Needed by")}>
              <input
                type="date"
                className="input"
                value={form.neededDate}
                onChange={(e) => set("neededDate", e.target.value)}
              />
            </Field>
            <Field name="contact" label={tx("Contact mobile (optional)")}>
              <input
                className="input"
                value={form.contactPhone}
                onChange={(e) => set("contactPhone", e.target.value)}
                placeholder="01XXXXXXXXX"
              />
            </Field>
          </div>
          <Field name="note" label={tx("অতিরিক্ত কথা (ঐচ্ছিক)")}>
            <textarea
              className="input min-h-20"
              value={form.extra}
              onChange={(e) => set("extra", e.target.value)}
              placeholder={tx("যেমন: অপারেশনের আগে আজ রাতেই লাগবে")}
            />
          </Field>
        </Card>
        </Reveal>

        <Reveal variant="scale">
        <Card className="flex min-w-0 flex-col">
          <CardHeader
            title={tx("বার্তা প্রিভিউ")}
            action={<CopyButton text={message} label={tx("বার্তা কপি করুন")} />}
          />
          <CardBody className="flex flex-1 flex-col">
          <pre className="mt-2 flex-1 whitespace-pre-wrap rounded-2xl bg-surface-2 p-4 text-sm leading-relaxed text-ink">
            {message}
          </pre>
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            <a
              href={whatsappShareUrl(message)}
              target="_blank"
              rel="noreferrer"
              className="btn bg-[#087749] text-white hover:opacity-90"
            >
              WhatsApp
            </a>
            <a href={smsShareUrl(message)} className="btn-outline">
              {tx("SMS পাঠান")}
            </a>
            <a
              href={facebookShareUrl(message)}
              target="_blank"
              rel="noreferrer"
              className="btn bg-[#1459B8] text-white hover:brightness-95"
            >
              Facebook
            </a>
          </div>
          <Callout tone="info" title={tx("অনুরোধও পোস্ট করুন")}>
            {tx(
              "Posting a request adds the patient's name, hospital and your note to the public list.",
            )}
            <div className="mt-3">
              <Link href={requestHref} className="btn-primary">
                {tx("অনুরোধ পোস্ট করুন")}
              </Link>
            </div>
          </Callout>
          </CardBody>
        </Card>
        </Reveal>
      </div>
    </div>
  );
}

function Field({
  name,
  label,
  children,
}: {
  name: string;
  label: string;
  children: React.ReactNode;
}) {
  const controlId = `sos-${name}`;
  const control = React.isValidElement(children)
    ? React.cloneElement(
        children as React.ReactElement<Record<string, unknown>>,
        { id: controlId, name },
      )
    : children;
  return (
    <FormField label={label} htmlFor={controlId}>
      {control}
    </FormField>
  );
}
