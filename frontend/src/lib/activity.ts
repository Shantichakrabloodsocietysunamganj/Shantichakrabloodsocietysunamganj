import { createClient } from "@/lib/supabase/client";

// Activity events are written through the staff-checked RPC; the actor is bound
// to auth.uid() server-side, so the browser cannot forge an identity.
export async function logActivity(action: string, detail?: string) {
  try {
    const supabase = createClient();
    await supabase.rpc("log_activity_event", {
      p_action: action,
      p_detail: detail ?? null,
    });
  } catch {
    // logging ব্যর্থ হলেও মূল কাজ ব্যাহত না হয়
  }
}
