/**
 * Web Push পেলোড তৈরি (Phase 29)।
 *
 * ডাটাবেসের ট্রিগার notifications সারি থেকে dispach payload পাঠায়;
 * এখানে সেটা নিরাপদ করে তোলা হয়: লিংক শুধু নিজের সাইটের আপেক্ষিক
 * পথ হতে পারবে (open-redirect নয়), শিরোনাম/বার্তা দৈর্ঘ্য সীমিত।
 */

export type PushDispatchBody = {
  notification_id?: string;
  user_id?: string;
  title?: string;
  body?: string;
  link?: string | null;
  type?: string | null;
};

export type PushPayload = {
  title: string;
  body: string;
  link: string;
  tag?: string;
  icon: string;
  badge: string;
};

/** শুধু নিজের সাইটের আপেক্ষিক পথ অনুমোদিত — বাইরের URL নয়। */
export function sanitizePushLink(link: string | null | undefined): string {
  if (!link) return "/notifications";
  const l = link.trim();
  if (l.startsWith("/") && !l.startsWith("//") && !l.startsWith("/\\")) {
    return l.slice(0, 200);
  }
  return "/notifications";
}

export function buildPushPayload(b: PushDispatchBody): PushPayload {
  const title =
    (b.title ?? "").trim().replace(/\s+/g, " ").slice(0, 120) ||
    "শান্তিচক্র ব্লাড সোসাইটি";
  const body = (b.body ?? "").trim().replace(/\s+/g, " ").slice(0, 240);
  const tag = (b.notification_id ?? "").trim().slice(0, 36);
  return {
    title,
    body,
    link: sanitizePushLink(b.link),
    ...(tag ? { tag } : {}),
    icon: "/icons/icon-192.png",
    badge: "/icons/icon-192.png",
  };
}
