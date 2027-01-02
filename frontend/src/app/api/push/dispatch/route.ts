import { NextRequest, NextResponse } from "next/server";
type WebpushLib = typeof import("web-push");
let webpushP: Promise<WebpushLib> | null = null;

/**
 * web-push is CommonJS (`export =`): Next's bundler provides NO default
 * export for it, so a static default import is undefined at runtime and
 * the first real subscription crashed this route with 500 (verified in
 * production 2027-01-02). A dynamic import of a CJS module always
 * exposes `default` = module.exports in Node — load it lazily instead.
 */
function loadWebpush(): Promise<WebpushLib> {
  if (!webpushP) {
    webpushP = (async () => {
      const m = (await import("web-push")) as unknown as {
        default?: WebpushLib;
      } & WebpushLib;
      return m.default ?? m;
    })();
  }
  return webpushP;
}
import { createClient } from "@/lib/supabase/server";
import { buildPushPayload, type PushDispatchBody } from "@/lib/push-payload";

/**
 * Phase 29 — Web Push dispatch.
 *
 * notifications সারি তৈরি হলেই ডাটাবেস ট্রিগার (pg_net) এখানে
 * x-push-secret হেডারসহ POST করে। সিক্রেট যাচাই করে ব্যবহারকারীর
 * সাবস্ক্রিপশনগুলোতে VAPID স্বাক্ষরিত পুশ পাঠানো হয় এবং প্রতিটি
 * ফলাফল notification_deliveries-এ লগ করা হয় (phase29 RPC দিয়ে)।
 */

export const runtime = "nodejs";
export const maxDuration = 30;

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(req: NextRequest) {
  const secret = process.env.PUSH_WEBHOOK_SECRET ?? "";
  const given = req.headers.get("x-push-secret") ?? "";
  if (!secret || given !== secret) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  let body: PushDispatchBody;
  try {
    body = (await req.json()) as PushDispatchBody;
  } catch {
    return NextResponse.json({ ok: false, error: "bad_json" }, { status: 400 });
  }
  if (!UUID_RE.test(body.user_id ?? "") || !UUID_RE.test(body.notification_id ?? "")) {
    return NextResponse.json({ ok: false, error: "bad_request" }, { status: 400 });
  }

  const supabase = await createClient();
  const log = (args: {
    status: "sent" | "skipped" | "failed" | "not_configured";
    reason?: string;
    endpoint?: string;
  }) =>
    supabase.rpc("log_push_delivery", {
      p_secret: secret,
      p_notification_id: body.notification_id,
      p_user_id: body.user_id,
      p_status: args.status,
      p_reason: args.reason ?? null,
      p_endpoint: args.endpoint ?? null,
    });

  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
  const priv = process.env.VAPID_PRIVATE_KEY ?? "";
  const subject =
    process.env.VAPID_SUBJECT ?? "mailto:shantichakrabloodsociety@gmail.com";
  if (!pub || !priv) {
    await log({ status: "not_configured", reason: "vapid env missing" });
    return NextResponse.json({ ok: false, error: "not_configured" }, { status: 503 });
  }

  const { data: subs, error: subsErr } = await supabase.rpc(
    "get_push_subscriptions_for_dispatch",
    { p_secret: secret, p_user_id: body.user_id },
  );
  if (subsErr) {
    await log({ status: "failed", reason: `subscriptions lookup failed: ${subsErr.message}`.slice(0, 290) });
    return NextResponse.json({ ok: false, error: "lookup_failed" }, { status: 502 });
  }
  const list = (Array.isArray(subs) ? subs : []) as Array<{
    endpoint: string;
    p256dh: string;
    auth: string;
  }>;
  if (list.length === 0) {
    await log({ status: "skipped", reason: "no_subscriptions" });
    return NextResponse.json({ ok: true, sent: 0, skipped: 1 });
  }

  let sendNotification: WebpushLib["sendNotification"];
  try {
    const webpush = await loadWebpush();
    webpush.setVapidDetails(subject, pub, priv);
    sendNotification = webpush.sendNotification.bind(webpush);
  } catch (e) {
    await log({
      status: "failed",
      reason: `vapid init failed: ${String((e as Error)?.message ?? e)}`.slice(0, 290),
    });
    return NextResponse.json({ ok: false, error: "vapid_init_failed" }, { status: 503 });
  }
  const payload = JSON.stringify(buildPushPayload(body));
  let sent = 0;
  let failed = 0;
  let gone = 0;

  for (const s of list) {
    try {
      await sendNotification(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        payload,
        { TTL: 3600, urgency: "normal" },
      );
      sent++;
      await log({ status: "sent", endpoint: s.endpoint });
    } catch (e) {
      const err = e as { statusCode?: number; message?: string };
      const code = err?.statusCode;
      const isGone = code === 404 || code === 410;
      if (isGone) {
        gone++;
        await supabase.rpc("delete_push_subscription_by_endpoint", {
          p_secret: secret,
          p_endpoint: s.endpoint,
        });
      } else {
        failed++;
      }
      await log({
        status: "failed",
        reason: `${code ?? "network"}: ${String(err?.message ?? e)}`.slice(0, 290),
        endpoint: s.endpoint,
      });
    }
  }

  return NextResponse.json({ ok: true, sent, failed, gone });
}
