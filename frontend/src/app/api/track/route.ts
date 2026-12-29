import { NextRequest, NextResponse } from "next/server";

/**
 * কুকি-হীন পেজ-ভিউ গণনা (কোনো ব্যক্তিগত তথ্য নয়)।
 *
 * ব্রাউজার থেকে একটিমাত্র সংখ্যা আসে: কোন পথটি খোলা হলো। IP, user-agent বা
 * session কিছুই সংরক্ষণ করা হয় না; শুধু `page_views`-এ (দিন, পথ) অনুযায়ী
 * একটি কাউন্টার বাড়ে। তাই এটি Google Analytics-এর বিকল্প নয়, বরং "সাইটে
 * কতবার কী খোলা হলো" — যা নিরাপদে মাপা যায়।
 *
 * ব্যর্থতা কখনো ব্যবহারকারীকে দেখানো হয় না: সব ক্ষেত্রেই 204 ফেরে।
 */

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX_PER_MINUTE = 40;
const WINDOW_MS = 60_000;
const seen = new Map<string, { count: number; reset: number }>();

function allow(ip: string): boolean {
  const now = Date.now();
  const row = seen.get(ip);
  if (!row || now > row.reset) {
    seen.set(ip, { count: 1, reset: now + WINDOW_MS });
    // ম্যাপ অসীম বাড়তে না পারে — সরল best-effort পরিষ্কার
    if (seen.size > 5000) {
      for (const [k, v] of seen) if (now > v.reset) seen.delete(k);
    }
    return true;
  }
  row.count += 1;
  return row.count <= MAX_PER_MINUTE;
}

/** শুধু সাইটের ভেতরের পথ; query string ও বাইরের URL বাদ */
function cleanPath(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const path = value.split("?")[0].split("#")[0].slice(0, 120);
  if (!path.startsWith("/")) return null;
  if (!/^\/[A-Za-z0-9/_[\].-]*$/.test(path)) return null;
  return path;
}

function noContent() {
  return new NextResponse(null, {
    status: 204,
    headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
  });
}

export async function POST(req: NextRequest) {
  try {
    // একই সাইট থেকে আসা অনুরোধ ছাড়া কিছুই গণনা করি না
    const origin = req.headers.get("origin");
    const host = req.headers.get("host");
    if (!origin || !host || new URL(origin).host !== host) return noContent();

    const ip = (req.headers.get("x-forwarded-for") ?? "unknown").split(",")[0].trim();
    if (!allow(ip)) return noContent();

    const body = await req.json().catch(() => null);
    const path = cleanPath((body as { path?: unknown } | null)?.path);
    if (!path) return noContent();

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return noContent();

    await fetch(`${url}/rest/v1/rpc/log_page_view`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        apikey: key,
        authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({ p_path: path }),
      // কাউন্টার বাড়াতে দেরি হলে ব্যবহারকারী অপেক্ষা করবে না
      signal: AbortSignal.timeout(2500),
    }).catch(() => undefined);

    return noContent();
  } catch {
    return noContent();
  }
}
