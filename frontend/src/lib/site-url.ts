// =============================================================
//  Site URL — একটাই উৎস।
//  আগে প্রোডাকশন ডোমেইন ৩৩ ফাইলে ১০১ বার hardcode ছিল; ডোমেইন
//  বদলালে sitemap / robots / canonical / JSON-LD সব ভেঙে যেত।
//
//  Vercel-এ `NEXT_PUBLIC_SITE_URL` সেট করুন (যেমন
//  https://shantichakrabloodsociety.rahatahmed.site). না থাকলে
//  নিচের ডিফল্ট ব্যবহার হবে, তাই বর্তমান আচরণ অপরিবর্তিত।
// =============================================================

const FALLBACK = "https://shantichakrabloodsociety.rahatahmed.site";

function resolveSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) return FALLBACK;
  // ট্রেইলিং স্ল্যাশ বাদ — সব জায়গায় `${SITE_URL}/path` ধরে লেখা হয়
  const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  return withProtocol.replace(/\/+$/, "");
}

export const SITE_URL = resolveSiteUrl();

/** যেকোনো রুটের absolute URL */
export function absoluteUrl(path = "/"): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export const SITE_NAME = "Shantichakra Blood Society Sunamganj";
export const SITE_NAME_BN = "শান্তিচক্র ব্লাড সোসাইটি সুনামগঞ্জ";
