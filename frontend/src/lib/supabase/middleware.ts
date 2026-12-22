import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isStaffRole } from "@/lib/roles";
import { mfaEnforcedFor, readAal } from "@/lib/mfa";

// প্রতিটা request-এ session refresh করে (Supabase Auth-এর জন্য জরুরি)
export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co",
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder",
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options: Record<string, unknown> }[]) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // getUser কল করা হচ্ছে যাতে session রিফ্রেশ হয়
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const path = request.nextUrl.pathname;
  const onAdmin = path === "/admin" || path.startsWith("/admin/");
  const onDashboard = path === "/dashboard" || path.startsWith("/dashboard/");
  // settings গেটের বাইরে — সেখানেই 2FA সেটআপ/যাচাই হয়, তাই সেটিকে আটকালে ঢোকারই উপায় থাকত না।
  const onSettings = path === "/dashboard/settings" || path.startsWith("/dashboard/settings/");

  if (user && (onAdmin || onDashboard)) {
    let role: string | null = null;
    if (onAdmin) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role, is_active")
        .eq("id", user.id)
        .maybeSingle();
      if (!profile?.is_active) {
        return NextResponse.redirect(new URL("/dashboard", request.url));
      }
      if (!isStaffRole(profile.role)) {
        // A delegated reviewer may enter ONLY this module, not the broader
        // admin surface. The RPC enforces active/expiry/org scope in the DB.
        if (path !== "/admin/donor-requests") {
          return NextResponse.redirect(new URL("/dashboard", request.url));
        }
        const { data: mayReview, error } = await supabase.rpc("has_permission", {
          p_permission_key: "donor.contact.requests.manage",
          p_org_id: null,
        });
        if (error || mayReview !== true) {
          return NextResponse.redirect(new URL("/dashboard", request.url));
        }
      }
      role = profile.role;
    }

    // MFA গেট (PLAN P0.3): প্রতিষ্ঠাতা/সভাপতি/ক্যাশিয়ার aal2 সেশন ছাড়া
    // ড্যাশবোর্ড/অ্যাডমিনে ঢোকা যাবে না — সরাসরি 2FA পাতায় পাঠানো হয়।
    if (!onSettings) {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (readAal(session?.access_token) !== "aal2") {
        if (role === null) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("role")
            .eq("id", user.id)
            .maybeSingle();
          role = profile?.role ?? null;
        }
        if (mfaEnforcedFor(role)) {
          const gate = new URL("/dashboard/settings", request.url);
          gate.searchParams.set("mfa", "required");
          return NextResponse.redirect(gate);
        }
      }
    }
  } else if (!user && /^\/(admin|dashboard|notifications)(\/|$)/.test(path)) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", path);
    return NextResponse.redirect(login);
  }

  return supabaseResponse;
}
