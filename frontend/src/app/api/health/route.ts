import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";

/** Public process liveness only. No DB/Auth probe, environment or user data. */
export function GET() {
  return NextResponse.json({ status: "alive", scope: "application-process-only" }, {
    headers: {
      "Cache-Control": "no-store, max-age=0",
      "X-Robots-Tag": "noindex, nofollow",
      "Referrer-Policy": "no-referrer",
    },
  });
}
