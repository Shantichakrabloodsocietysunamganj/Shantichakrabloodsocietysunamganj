import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// ইমেইল কনফার্মেশন / পাসওয়ার্ড রিসেট / OAuth রিডাইরেক্ট হ্যান্ডলার
export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const next = requestUrl.searchParams.get("next") ?? "/";

  if (!code) {
    // `code` ছাড়া এখানে আসার মানে লিংকটা ব্যবহার হয়ে গেছে, মেয়াদ শেষ,
    // অথবা ভুল জায়গায় কনফিগার করা redirect। আগে ব্যবহারকারী নিঃশব্দে
    // হোমপেজে পড়তেন — সেশন ছাড়াই, কোনো ব্যাখ্যা ছাড়াই। তাই chaos না
    // করে স্পষ্ট করে বলা হয়, আর গন্তব্য শুধু নিজের সাইটেই সীমিত।
    return NextResponse.redirect(
      requestUrl.origin + "/login?error=link_used",
    );
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    console.error("[auth/callback] exchangeCodeForSession", error.status, error.code);
    return NextResponse.redirect(
      requestUrl.origin + "/login?error=link_used",
    );
  }

  // ওপেন রিডাইরেক্ট নয় — শুধু সাইটের ভেতরের পথ
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/";
  return NextResponse.redirect(requestUrl.origin + safeNext);
}
