// Activity events are written through the staff-checked RPC; the actor is bound
// to auth.uid() server-side, so the browser cannot forge an identity.
export async function logActivity(action: string, detail?: string) {
  try {
    // ক্লায়েন্ট চাহিদা-অনুযায়ী লোড হয় — নইলে `logActivity` আমদানি করা প্রতিটি
    // অ্যাডমিন পাতা প্রথম বান্ডলেই supabase-js টেনে আনত।
    const { createClient } = await import("@/lib/supabase/client");
    const supabase = createClient();
    await supabase.rpc("log_activity_event", {
      p_action: action,
      p_detail: detail ?? null,
    });
  } catch {
    // logging ব্যর্থ হলেও মূল কাজ ব্যাহত না হয়
  }
}
