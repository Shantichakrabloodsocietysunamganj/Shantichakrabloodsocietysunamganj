import { QRCodeSVG } from "qrcode.react";
import { absoluteUrl } from "@/lib/site-url";

// The QR is a pointer, never a bearer credential. The destination requires
// authentication and get_dues_receipt still determines access on each visit.
export default function ReceiptLookup({ id, en }: { id: string; en: boolean }) {
  const url = absoluteUrl(`/dashboard/dues/receipts/${encodeURIComponent(id)}`);
  const title = en ? "Check the current receipt" : "রসিদের বর্তমান অবস্থা দেখুন";
  return (
    <section className="mt-4 flex break-inside-avoid flex-wrap items-center gap-3 border-t border-line pt-3">
      <QRCodeSVG value={url} title={title} size={120} level="M" marginSize={4} />
      <div className="min-w-0 flex-1 basis-40 text-left">
        <h2 className="text-sm font-bold text-ink">{title}</h2>
        <p className="mt-1 text-xs leading-relaxed text-ink-2">
          {en
            ? "Scan and sign in with an authorized account. Compare the receipt code, month, amount and status. The QR alone is not proof of payment."
            : "স্ক্যান করে অনুমোদিত অ্যাকাউন্টে লগইন করুন। রসিদ কোড, মাস, টাকা ও অবস্থা মিলিয়ে দেখুন। শুধু QR কোড পরিশোধের প্রমাণ নয়।"}
        </p>
      </div>
    </section>
  );
}
