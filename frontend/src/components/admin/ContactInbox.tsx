"use client";

// অ্যাডমিনের যোগাযোগ-বার্তার তালিকা (contacts ট্যাব)। admin/page.tsx থেকে আলাদা।
import { Empty } from "@/components/admin/OverviewParts";
import { Card, CardBody } from "@/components/ui/Card";

type Contact = { id: string; name: string; email: string; phone: string; message: string };

type Props = {
  contacts: Contact[];
  onDelete: (id: string) => void;
  tx: (text: string) => string;
};

export default function ContactInbox({ contacts, onDelete, tx }: Props) {
  return (
    <div className="space-y-3">
      {contacts.length === 0 ? (
        <Empty text={tx("কোনো বার্তা নেই।")} />
      ) : (
        contacts.map((c) => (
          <Card key={c.id} className="p-5">
          <CardBody>
            <div className="flex justify-between gap-3">
              <div>
                <p className="font-semibold text-ink">{c.name}</p>
                <p className="text-xs text-ink-3">
                  {c.email} • {c.phone}
                </p>
              </div>
              <button
                onClick={() => onDelete(c.id)}
                className="btn-ghost btn-sm text-xs text-blood"
              >
                ✕
              </button>
            </div>
            <p className="mt-2 text-sm text-ink-2">{c.message}</p>
          </CardBody>
        </Card>
        ))
      )}
    </div>
  );
}
