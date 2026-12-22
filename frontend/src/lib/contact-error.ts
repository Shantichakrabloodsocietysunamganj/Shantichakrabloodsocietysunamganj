import { NextResponse } from "next/server";
import { site } from "@/data/site";
import { toBdE164 } from "@/lib/phone";

/**
 * `/api/…/contact` — নম্বর পাওয়া না গেলে আগে শুধু
 * `{"error":"Unable to contact donor"}` ফেরত আসত।
 *
 * ব্যবহারকারী WhatsApp বোতামে চাপ দিতেন, ব্রাউজারে একটা সাদা পাতায়
 * JSON দেখা যেত, আর বেরোনোর কোনো লিঙ্ক ছিল না — অর্থাৎ "কিছু কাজ করছে না"।
 *
 * এখন একই স্ট্যাটাস কোড, কিন্তু তার বদলে ছোট একটা HTML পাতা যায় যেখানে
 * কী হয়েছে এবং এরপর কী করা যায় (ফোন / রক্তের অনুরোধ / ফিরে যাওয়া) —
 * ব্যবহারকারীর নিজের ভাষায়। JSON চাওয়া হলে আগের মতোই JSON যায়।
 */

const COPY = {
  bn: {
    title: "নম্বরটি এখন দেখানো যাচ্ছে না",
    back: "ফিরে যান",
    call: "সোসাইটিতে ফোন করুন",
    request: "রক্তের অনুরোধ করুন",
    donors: "রক্তদাতা খুঁজুন",
    reasons: {
      auth: "রক্তদাতার ফোন নম্বর শুধু অনুমোদিত সদস্যরা দেখতে পান। অ্যাকাউন্টে লগইন করে অনুমোদনের জন্য আবেদন করতে পারেন।",
      rate: "অনেকবার চেষ্টা করা হয়েছে। এক মিনিট অপেক্ষা করে আবার চেষ্টা করুন।",
      gone: "এই অনুরোধটি আর লাইভ নেই, অথবা এখনো প্রকাশ করা হয়নি।",
      generic: "নম্বরটি পাওয়া যায়নি। নম্বরটি হয়তো বদলে গেছে বা সরিয়ে ফেলা হয়েছে।",
    },
    login: "লগইন করুন",
  },
  en: {
    title: "This number can’t be shown right now",
    back: "Go back",
    call: "Call the society",
    request: "Request blood",
    donors: "Find donors",
    reasons: {
      auth: "Donor phone numbers are visible to approved members only. Log in and apply for approval to see them.",
      rate: "Too many attempts. Please wait a minute and try again.",
      gone: "This request is no longer live, or has not been published yet.",
      generic: "We could not get that number. It may have changed or been removed.",
    },
    login: "Log in",
  },
} as const;

export type ContactFailure = "auth" | "rate" | "gone" | "generic";

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * নম্বর না পাওয়ার কারণ + স্ট্যাটাস কোড।
 * `kind` থেকে জানা যায় কারণটি — বার্তায় সেই কারণটাই আসে।
 */
export function contactFailure(kind: ContactFailure, status: number, request: Request) {
  const wantsJson = request.headers.get("accept")?.includes("application/json");
  if (wantsJson) {
    return NextResponse.json({ error: COPY.en.reasons[kind] }, { status, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex", "Referrer-Policy": "no-referrer" } });
  }

  // ভাষা: কুকি → নাহলে বাংলা (সাইটের ডিফল্ট)
  const cookie = request.headers.get("cookie") ?? "";
  const lang = /(?:^|;\s*)lang=en(?:;|$)/.test(cookie) ? "en" : "bn";
  const c = COPY[lang];
  const tel = toBdE164(site.phone) ?? site.phone;
  // EscapeHtml does not make javascript: or external URLs safe as links.
  let backHref = "/";
  try {
    const target = new URL(request.headers.get("referer") ?? "/", request.url);
    if (target.origin === new URL(request.url).origin && ["http:", "https:"].includes(target.protocol)) {
      backHref = target.pathname + target.search + target.hash;
    }
  } catch { /* Untrusted header: use the safe home link. */ }

  const html = `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${escapeHtml(c.title)} | ${escapeHtml(site.nameEn)}</title>
<style>
  :root { color-scheme: light dark; }
  body { margin:0; min-height:100vh; display:flex; align-items:center; justify-content:center;
         font-family: system-ui, -apple-system, "Segoe UI", "Hind Siliguri", sans-serif;
         background:#f6f8fb; color:#0b1b33; padding:24px; }
  @media (prefers-color-scheme: dark) { body { background:#07111f; color:#e8eef8; } .card { background:#0d1a2b; border-color:#1e3350; } }
  .card { background:#fff; border:1px solid #dde5f0; border-radius:16px; padding:28px 24px; max-width:34rem; width:100%;
          box-shadow:0 1px 2px rgba(11,27,51,.06); }
  h1 { font-size:1.25rem; margin:0 0 10px; }
  p { margin:0 0 20px; line-height:1.65; color:inherit; opacity:.82; }
  .row { display:flex; flex-wrap:wrap; gap:10px; }
  a { display:inline-block; padding:11px 18px; border-radius:10px; font-weight:600; text-decoration:none;
      min-height:44px; line-height:22px; }
  .primary { background:#0b4f9c; color:#fff; }
  .ghost { border:1px solid currentColor; color:inherit; }
</style>
</head>
<body>
  <main class="card">
    <h1>${escapeHtml(c.title)}</h1>
    <p>${escapeHtml(c.reasons[kind])}</p>
    <div class="row">
      <a class="primary" href="tel:${escapeHtml(tel)}">${escapeHtml(c.call)} · ${escapeHtml(site.phone)}</a>
      <a class="ghost" href="/request-blood">${escapeHtml(c.request)}</a>
      <a class="ghost" href="${escapeHtml(backHref)}">${escapeHtml(c.back)}</a>
    </div>
  </main>
</body>
</html>`;

  return new NextResponse(html, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      // নম্বর সংক্রান্ত এরর কখনো search engine-এ যাওয়া উচিত নয়
      "X-Robots-Tag": "noindex",
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}
