import type { ReactNode } from "react";
import { Card, CardBody } from "@/components/ui/Card";

/**
 * AdminPageHeader — Phase 7 Blueprint-এর admin page-header প্যাটার্ন
 * (Blueprint: title + primary action + বিবরণ)। /admin overview-এর
 * বিদ্যমান hero কার্ডের হুবহু চেহারা সংরক্ষণ করে; অন্য admin পেজগুলো
 * ধাপে ধাপে এটা গ্রহণ করবে। রুট/গার্ড/permission-এ কোনো বদল নয়।
 */
export default function AdminPageHeader({
  title,
  description,
  action,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <Card className="mb-6 bg-app-hero p-4 sm:p-6">
      <CardBody className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
            {title}
          </h1>
          {description ? <p className="text-sm text-ink-2">{description}</p> : null}
        </div>
        {action ? <div className="flex flex-wrap gap-2">{action}</div> : null}
      </CardBody>
    </Card>
  );
}
