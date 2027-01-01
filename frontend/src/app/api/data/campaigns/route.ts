import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * পাবলিক ক্যাম্পেইন-তালিকা — সাইটের ব্যানার পর্দাটি এখান থেকেই নেয়।
 *
 * কেন আলাদা রুট: ব্যানারটি ক্লায়েন্ট-কম্পোনেন্ট (প্রতি মিনিটে সময়ের হিসাব
 * বদলায়), আর ব্রাউজার থেকে সরাসরি Supabase ডাকলে সেটা সাইটের নিজের
 * লুক-অ্যান্ড-ফিল-এর বাইরে চলে যায়। তাই সার্ভার একবার পড়ে দেয়।
 *
 * গোপনীয়তা: কেবল `campaigns` টেবিলের পাবলিক কলাম; কোনো ফোন বা তালিকা নয়।
 */
// A backend failure must not be cached as an empty successful list.
export const dynamic = "force-dynamic";

function unavailable() {
  // Fixed event only: never log raw DB messages, tokens or request data.
  console.error("public_campaigns_unavailable");
  return NextResponse.json(
    { error: "campaigns_unavailable" },
    { status: 503, headers: { "Cache-Control": "no-store", "Retry-After": "30" } },
  );
}

export async function GET() {
  try {
    const supabase = await createClient();
    const extended = await supabase
      .from("campaigns")
      .select("id, title, kind, starts_at, ends_at, venue, district, upazila, details, is_public, cover_url, report_text, report_url")
      .eq("is_public", true)
      .is("deleted_at", null)
      .order("starts_at", { ascending: true })
      .limit(50);

    if (!extended.error) {
      return NextResponse.json({ campaigns: extended.data ?? [] }, { headers: { "Cache-Control": "no-store" } });
    }

    // Pre-phase19 databases lack cover/report columns — retry with the
    // original field list instead of failing the whole list.
    const { data, error } = await supabase
      .from("campaigns")
      .select("id, title, kind, starts_at, ends_at, venue, district, upazila, details, is_public")
      .eq("is_public", true)
      .is("deleted_at", null)
      .order("starts_at", { ascending: true })
      .limit(50);

    if (error) {
      return unavailable();
    }
    return NextResponse.json({ campaigns: data ?? [] }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return unavailable();
  }
}
