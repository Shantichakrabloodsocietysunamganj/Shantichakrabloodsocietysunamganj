"use client";

import type { PublicBloodRequest } from "@/lib/types";
import { site } from "@/data/site";
import { useTr } from "@/lib/useLang";
import { maskName } from "@/lib/sanitize";
import { absoluteUrl } from "@/lib/site-url";

// WhatsApp-এ রক্তের অনুরোধ শেয়ার করার বাটন।
// Share text contains only public-safe fields — never contact_phone or medical data.
export default function WhatsAppShare({
  req,
  surface = "list",
}: {
  req: PublicBloodRequest;
  surface?: "success" | "detail" | "list";
}) {
  const { t: tx, en } = useTr();
  const text =
    `*${tx("রক্তের অনুরোধ")}*` +
    "\n\n" +
    `${tx("রোগী")}: ${maskName(req.patient_name)}\n` +
    `${tx("গ্রুপ")}: ${req.blood_group}\n` +
    `${tx("ইউনিট")}: ${req.units_needed}\n` +
    `${tx("হাসপাতাল")}: ${req.hospital}\n` +
    `${tx("এলাকা")}: ${tx(req.upazila)}\n` +
    `${tx("তারিখ")}: ${req.needed_date}\n\n` +
    // লিংক ছাড়া বার্তা পেলে দাতা যোগাযোগের পথ পেতেন না।
    `${en ? "Details and contact" : "বিস্তারিত ও যোগাযোগ"}: ${absoluteUrl(`/requests/${req.id}`)}\n\n` +
    `— ${tx(site.name)}`;

  const url = `https://wa.me/?text=${encodeURIComponent(text)}`;

  return (
    <a
      data-surface={surface}
      href={url}
      target="_blank"
      rel="noreferrer"
      className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl bg-[#087749] px-3.5 py-2 text-sm font-semibold text-white transition hover:brightness-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#128C7E]"
      aria-label={tx("WhatsApp-এ শেয়ার করুন")}
    >
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M.057 24l1.687-6.163a11.867 11.867 0 0 1-1.587-5.945C.16 5.335 5.495 0 12.05 0a11.817 11.817 0 0 1 8.413 3.488 11.824 11.824 0 0 1 3.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 0 1-5.688-1.448L.057 24z" />
      </svg>
      {tx("শেয়ার")}
    </a>
  );
}
