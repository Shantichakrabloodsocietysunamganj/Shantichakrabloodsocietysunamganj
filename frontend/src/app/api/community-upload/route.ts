import { NextRequest, NextResponse } from "next/server";
import { tr, type Lang } from "@/lib/i18n";
import { v2 as cloudinary } from "cloudinary";
import { getSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { mfaEnforcedFor } from "@/lib/mfa";
import { getClientIp } from "@/lib/ip";

// সার্ভার-সাইড Cloudinary কনফিগ (secret ব্রাউজারে যায় না)
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

/**
 * Community photo upload — any active signed-in member may post blood
 * photos (the staff-only /api/upload donor-photo route is unchanged).
 * Staff sessions still need AAL2, exactly like the donor-photo route.
 * Images are magic-byte checked, re-encoded to JPEG by Cloudinary with
 * EXIF stripped, and capped at 200 KB like the rest of the site.
 */

const MAX_SIZE = 200 * 1024;

const MAGIC: { type: string; bytes: number[] }[] = [
  { type: "image/jpeg", bytes: [0xff, 0xd8, 0xff] },
  { type: "image/png", bytes: [0x89, 0x50, 0x4e, 0x47] },
  { type: "image/gif", bytes: [0x47, 0x49, 0x46, 0x38] },
  { type: "image/webp", bytes: [0x52, 0x49, 0x46, 0x46] },
  { type: "image/bmp", bytes: [0x42, 0x4d] },
];

function detectImage(buf: Buffer): string | null {
  for (const m of MAGIC) {
    if (m.bytes.every((b, i) => buf[i] === b)) {
      if (m.type === "image/webp" && buf.toString("ascii", 8, 12) !== "WEBP") continue;
      return m.type;
    }
  }
  return null;
}

const RATE_MAX = 20;
const RATE_WINDOW_MS = 60_000;
const hits = new Map<string, { count: number; first: number }>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const e = hits.get(ip);
  if (!e || now - e.first > RATE_WINDOW_MS) {
    hits.set(ip, { count: 1, first: now });
    return false;
  }
  e.count += 1;
  return e.count > RATE_MAX;
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session.user || !session.profile?.is_active) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (mfaEnforcedFor(session.profile.role)) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (error || data?.currentLevel !== "aal2") {
      return NextResponse.json({ error: "MFA required" }, { status: 403 });
    }
  }

  const lang: Lang = req.cookies.get("lang")?.value === "en" ? "en" : "bn";
  const msg = (s: string) => tr(s, lang);
  try {
    const ip = getClientIp(req);
    if (rateLimited(ip)) {
      return NextResponse.json(
        { error: msg("Too many uploads. Please try again a little later.") },
        { status: 429 },
      );
    }

    const form = await req.formData();
    const file = form.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: msg("No file was found") }, { status: 400 });
    }
    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { error: msg("Photo must be within 200 KB") },
        { status: 400 },
      );
    }
    if (!file.type.startsWith("image/") || file.type === "image/svg+xml") {
      return NextResponse.json({ error: msg("Please upload an image only") }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const realType = detectImage(buffer);
    if (!realType) {
      return NextResponse.json({ error: msg("That file is not a valid image") }, { status: 400 });
    }

    const b64 = buffer.toString("base64");
    const dataURI = `data:${realType};base64,${b64}`;

    const result = await cloudinary.uploader.upload(dataURI, {
      folder: "shantichakra/community",
      allowed_formats: ["jpg", "png", "gif", "webp"],
      format: "jpg",
      use_filename: false,
      unique_filename: true,
      transformation: [
        { width: 1200, height: 1200, crop: "limit", flags: "strip_profile" },
      ],
    });

    return NextResponse.json({ url: result.secure_url });
  } catch {
    console.error("community_upload_failed");
    return NextResponse.json({ error: msg("Photo upload failed") }, { status: 500 });
  }
}
