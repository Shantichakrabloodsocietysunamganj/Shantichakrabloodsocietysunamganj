"use client";

// অ্যাডমিনের অনুরোধ তালিকা (requests ট্যাব) — CSV, বাল্ক ডিলিট, সিলেকশন
// এবং প্রতিটি অনুরোধের স্ট্যাটাস অ্যাকশন। admin/page.tsx থেকে আলাদা।
import { Trash2 } from "lucide-react";
import BloodGroupBadge from "@/components/BloodGroupBadge";
import StatusBadge from "@/components/StatusBadge";
import { Empty, RequestActions } from "@/components/admin/OverviewParts";
import { Card, CardBody } from "@/components/ui/Card";

type Props = {
  requests: any[];
  selected: Set<string>;
  bulkBusy: boolean;
  tx: (text: string) => string;
  onToggle: (id: string) => void;
  onToggleAll: () => void;
  onBulkDelete: () => void;
  onExport: () => void;
  onChanged: () => void;
};

export default function RequestsTable({
  requests,
  selected: selectedReqs,
  bulkBusy,
  tx,
  onToggle,
  onToggleAll,
  onBulkDelete,
  onExport,
  onChanged,
}: Props) {
  return (
    <div className="space-y-3">
      <div className="flex justify-end gap-2">
        <button
          onClick={onExport}
          className="btn-outline btn-sm text-xs"
        >
          {tx("⬇️ CSV ডাউনলোড")}
        </button>
      </div>
      {/* Bulk action bar */}
      {selectedReqs.size > 0 && (
        <div className="flex items-center justify-between rounded-xl bg-tint p-3">
          <span className="text-sm font-medium text-brand">
            {selectedReqs.size} {tx("টি নির্বাচিত")}
          </span>
          <div className="flex gap-2">
            <button
              onClick={onBulkDelete}
              disabled={bulkBusy}
              className="btn-ghost btn-sm text-xs text-blood"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden /> Bulk Delete
            </button>
          </div>
        </div>
      )}
      {/* Select all */}
      <div className="flex items-center gap-2 px-1">
        <input
          type="checkbox"
          checked={
            selectedReqs.size === requests.length && requests.length > 0
          }
          onChange={onToggleAll}
          className="h-4 w-4 rounded border-line-strong text-brand"
        />
        <span className="text-sm text-ink-2">{tx("সব নির্বাচন করুন")}</span>
      </div>
      {requests.length === 0 ? (
        <Empty text={tx("কোনো অনুরোধ নেই।")} />
      ) : (
        requests.map((r) => (
          <Card
            key={r.id}
            className={`p-5 ${selectedReqs.has(r.id) ? "ring-2 ring-brand-300" : ""}`}
          >
          <CardBody>
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={selectedReqs.has(r.id)}
                onChange={() => onToggle(r.id)}
                className="mt-1 h-4 w-4 rounded border-line-strong text-brand"
              />
              <div className="flex-1">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <BloodGroupBadge group={r.blood_group} />
                    <div>
                      <p className="font-semibold text-ink">
                        {r.patient_name}
                      </p>
                      <p className="text-sm text-ink-2">
                        {r.hospital}, {r.upazila} • {r.units_needed}{" "}
                        {tx("ইউনিট")} • {r.contact_phone}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={(r as any).status ?? "pending"} />
                </div>
                <RequestActions req={r} onChanged={onChanged} />
              </div>
            </div>
            </CardBody>
          </Card>
        ))
      )}
    </div>
  );
}
