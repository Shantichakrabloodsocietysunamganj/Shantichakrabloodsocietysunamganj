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


type CampaignRow = Record<string, unknown> & { id: string };

/**
 * Merge public aggregate registration counts (phase21) when the RPC
 * exists. Any failure leaves the rows untouched — counts are a
 * transparency extra, never a reason to fail the list. Aggregate
 * numbers only; no participant data leaves the database here.
 */
async function withParticipantCounts(
  supabase: unknown,
  rows: CampaignRow[],
): Promise<CampaignRow[]> {
  try {
    const rpc = (supabase as { rpc?: unknown }).rpc;
    if (typeof rpc !== "function" || rows.length === 0) return rows;
    const { data, error } = await (rpc as (
      name: string,
      args: Record<string, unknown>,
    ) => Promise<{ data: unknown; error: unknown }>)(
      "get_public_campaign_participant_counts",
      {},
    );
    if (error || !Array.isArray(data)) return rows;
    const counts = new Map<string, number>();
    for (const r of data as Array<Record<string, unknown>>) {
      const total = Number(r.registered_count ?? 0) + Number(r.attended_count ?? 0);
      if (typeof r.campaign_id === "string" && Number.isFinite(total)) {
        counts.set(r.campaign_id, total);
      }
    }
    if (counts.size === 0) return rows;
    return rows.map((c) => (counts.has(c.id) ? { ...c, participant_count: counts.get(c.id) } : c));
  } catch {
    return rows;
  }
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
      return NextResponse.json({ campaigns: await withParticipantCounts(supabase, (extended.data ?? []) as CampaignRow[]) }, { headers: { "Cache-Control": "no-store" } });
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
    return NextResponse.json({ campaigns: await withParticipantCounts(supabase, (data ?? []) as CampaignRow[]) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return unavailable();
  }
}
