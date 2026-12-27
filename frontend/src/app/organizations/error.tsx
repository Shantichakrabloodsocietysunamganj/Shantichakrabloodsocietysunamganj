"use client";

import { useTr } from "@/lib/useLang";
import { Card } from "@/components/ui/Card";

export default function OrganizationsError({ reset }: { reset: () => void }) {
  const { t } = useTr();
  return (
    <div className="container-page py-12">
      <Card className="space-y-4 p-6">
        <p role="alert">{t("Organizations could not be loaded. Please try again.")}</p>
        <button type="button" onClick={reset} className="btn-outline">{t("Try again")}</button>
      </Card>
    </div>
  );
}
