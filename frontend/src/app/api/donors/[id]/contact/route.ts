import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getClientIp, hashIp } from "@/lib/ip";
import { toBdE164, toWhatsAppNumber } from "@/lib/phone";
import { contactFailure } from "@/lib/contact-error";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const channel = request.nextUrl.searchParams.get("channel");

  // Input validation first — invalid id/channel never reach the database.
  if (!UUID_RE.test(id) || !["call", "whatsapp"].includes(channel ?? "")) {
    return contactFailure("generic", 400, request);
  }

  const ip = getClientIp(request);
  const ipHash = hashIp(ip, process.env.CONTACT_RATE_LIMIT_SALT ?? "donor-contact");

  const supabase = await createClient();
  const { data: phone, error } = await supabase.rpc("get_donor_contact", {
    p_donor_id: id,
    p_channel: channel,
    p_ip_hash: ipHash,
  });

  // Generic, non-revealing errors — never surface raw database messages.
  // 42501 = অনুমোদিত সদস্য ছাড়া নম্বর দেখা যায় না (Phase 3 donor-phone lockdown)
  if (error || typeof phone !== "string" || phone.length === 0) {
    const status =
      error?.code === "42900"
        ? 429
        : error?.code === "P0002"
          ? 404
          : error?.code === "42501"
            ? 401
            : 400;
    // 401 = অনুমোদিত সদস্য নয় · 429 = রেট লিমিট · নাহলে নম্বরই নেই
    return contactFailure(status === 401 ? "auth" : status === 429 ? "rate" : "generic", status, request);
  }

  // Normalize the phone centrally; reject if it is not a valid BD number.
  const destination =
    channel === "whatsapp"
      ? (() => {
          const wa = toWhatsAppNumber(phone);
          return wa ? `https://wa.me/${wa}` : null;
        })()
      : (() => {
          const e164 = toBdE164(phone);
          return e164 ? `tel:${e164}` : null;
        })();

  if (!destination) {
    return contactFailure("generic", 400, request);
  }

  const response = NextResponse.redirect(destination, 302);
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  response.headers.set("X-Robots-Tag", "noindex");
  return response;
}
