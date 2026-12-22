import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getClientIp, hashIp } from "@/lib/ip";
import { toBdE164, toWhatsAppNumber } from "@/lib/phone";
import { contactFailure } from "@/lib/contact-error";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const channel = request.nextUrl.searchParams.get("channel");

  if (!UUID_RE.test(id) || !["call", "whatsapp"].includes(channel ?? "")) {
    return contactFailure("generic", 400, request);
  }

  const ip = getClientIp(request);
  const ipHash = hashIp(ip, process.env.CONTACT_RATE_LIMIT_SALT ?? "request-contact");

  const supabase = await createClient();
  const { data: phone, error } = await supabase.rpc("get_request_contact", {
    p_request_id: id,
    p_channel: channel,
    p_ip_hash: ipHash,
  });

  if (error || typeof phone !== "string" || phone.length === 0) {
    // 429 = রেট লিমিট · 404 = অনুরোধটি নেই বা আর লাইভ নয়
    const status = error?.code === "42900" ? 429 : 404;
    return contactFailure(status === 429 ? "rate" : "gone", status, request);
  }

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
