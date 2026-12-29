// =====================================================================
//  লেজি ব্রাউজার ক্লায়েন্ট — প্রথম বান্ডলে supabase-js থাকে না
//
//  কেন: `@/lib/supabase/client` স্ট্যাটিকভাবে আমদানি করলে supabase-js পুরোটা
//  (আনুমানিক ৬৫ kB First Load JS) সেই পাতার প্রথম বান্ডলে ঢুকে যায় — যদিও
//  ক্লায়েন্ট দরকার হয় শুধু কোনো ক্লিক/এফেক্টের ভেতরে। `getBrowserClient()`
//  ডাকলে তবেই মডিউলটি ডাউনলোড ও পার্স হয়।
//
//  `createBrowserClient` একই URL/key-এর জন্য একটিই ইনস্ট্যান্স ফেরত দেয়,
//  তাই বারবার ডাকা নিরাপদ ও সস্তা (নতুন ক্লায়েন্ট বা নতুন auth-লিসেনার নয়)।
//
//  ব্যবহার:
//      import { getBrowserClient } from "@/lib/supabase/lazy";
//      const supabase = await getBrowserClient();
// =====================================================================
export async function getBrowserClient() {
  const { createClient } = await import("@/lib/supabase/client");
  return createClient();
}
