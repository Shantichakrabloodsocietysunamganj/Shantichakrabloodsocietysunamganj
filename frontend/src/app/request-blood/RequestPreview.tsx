"use client";

import { Eye, ShieldCheck } from "lucide-react";
import { useLang } from "@/lib/useLang";
import { trFor } from "@/lib/i18n";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Callout } from "@/components/ui/Callout";
import { Badge } from "@/components/ui/Badge";

/**
 * RequestPreview — জমা দেওয়ার আগেই দেখায়: অনুরোধ প্রকাশের পর সবাই কোন তথ্য দেখতে পাবে।
 * ফর্ম বদলালে preview আপডেট হয় — এটি মাস্টারপিস প্রবাহের "preview card"।
 * ফোন নম্বর কখনো প্রকাশ হয় না, তা স্পষ্ট করে দেখানো হয়।
 */
export default function RequestPreview({ form }: { form: Record<string, any> }) {
  const lang = useLang();
  const tx = (text: string) => trFor("app/request-blood", text, lang);

  const componentLabel = () => {
    const value = form.blood_component;
    if (value === "platelets") return tx("Platelets");
    if (value === "plasma") return tx("Plasma");
    return tx("Whole blood");
  };

  const rows: { value: string | number | null | undefined; badge?: boolean }[] = [
    { value: form.blood_group, badge: true },
    { value: form.units_needed },
    { value: form.patient_name },
    { value: form.hospital },
    { value: form.district },
    { value: form.upazila },
    { value: form.needed_date },
    { value: componentLabel() },
    { value: form.contact_name },
    { value: form.message },
  ];

  const labels = [
    tx("Blood group"),
    tx("Units needed"),
    tx("Patient name"),
    tx("Hospital"),
    tx("District"),
    tx("Upazila"),
    tx("Needed by"),
    tx("Component"),
    tx("Contact name"),
    tx("Note"),
  ];

  const filled = rows.filter((row) => String(row.value ?? "").trim() !== "").length;

  return (
    <Card variant="default" className="shadow-card">
      <CardHeader
        icon={<Eye className="h-5 w-5" aria-hidden="true" />}
        title={tx("Public preview")}
        subtitle={tx(`${filled} of ${rows.length} fields will appear publicly`)}
        action={
          <Badge tone="brand" dot>
            {tx("Live")}
          </Badge>
        }
      />
      <CardBody>
        <dl className="divide-y divide-line">
          {rows.map((row, i) => {
            const shown = String(row.value ?? "").trim();
            return (
              <div
                key={labels[i]}
                className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
              >
                <dt className="text-ui-sm font-semibold text-ink-3">{labels[i]}</dt>
                <dd className="min-w-0 text-right text-ui-sm font-medium text-ink">
                  {!shown ? (
                    <span className="text-ink-3/60">—</span>
                  ) : row.badge ? (
                    <Badge tone="blood">{shown}</Badge>
                  ) : (
                    <span className="break-words">{shown}</span>
                  )}
                </dd>
              </div>
            );
          })}
        </dl>
        <div className="mt-4">
          <Callout tone="warning">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              {tx("The contact mobile is never shown publicly — people reach you through the request link.")}
            </span>
          </Callout>
        </div>
      </CardBody>
    </Card>
  );
}
