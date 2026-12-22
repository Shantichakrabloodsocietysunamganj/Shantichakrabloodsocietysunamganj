import { NextRequest, NextResponse } from "next/server";
import { tr, type Lang } from "@/lib/i18n";
import { v2 as cloudinary } from "cloudinary";
import { getSession } from "@/lib/auth";
import { isStaffRole } from "@/lib/roles";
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

const MAX_SIZE = 200 * 1024; // ২০০ কিলোবাইট

// চিত্রের আসল magic bytes — যাতে ভুয়া content-type দিয়ে অন্য ফাইল আপলোড না হয়।
// SVG ইচ্ছাকৃতভাবে বাদ — SVG-তে script payload থাকতে পারে।
const MAGIC: { type: string; bytes: number[] }[] = [
  { type: "image/jpeg", bytes: [0xff, 0xd8, 0xff] },
  { type: "image/png", bytes: [0x89, 0x50, 0x4e, 0x47] },
  { type: "image/gif", bytes: [0x47, 0x49, 0x46, 0x38] },
  { type: "image/webp", bytes: [0x52, 0x49, 0x46, 0x46] }, // RIFF....WEBP
  { type: "image/bmp", bytes: [0x42, 0x4d] },
];

function detectImage(buf: Buffer): string | null {
  for (const m of MAGIC) {
    if (m.bytes.every((b, i) => buf[i] === b)) {
      // webp RIFF container — WEBP stamp পরে থাকে
      if (m.type === "image/webp" && buf.toString("ascii", 8, 12) !== "WEBP") continue;
      return m.type;
    }
  }
  return null;
}

// সাধারণ in-memory rate limiter (best-effort; warm instance-এ কাজ করে)
const RATE_MAX = 20; // প্রতি IP ৬০ সেকেন্ডে সর্বোচ্চ ২০টি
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
  if (!session.user || !session.profile?.is_active || !isStaffRole(session.profile.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // API paths do not pass through the dashboard MFA gate. Validate the
  // privileged session before parsing bytes or calling the upload provider.
  if (mfaEnforcedFor(session.profile.role)) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (error || data?.currentLevel !== "aal2") {
      return NextResponse.json({ error: "MFA required" }, { status: 403 });
    }
  }

  // Error strings are shown directly to the user, so honour the
  // language they picked (stored in the `lang` cookie).
  const lang: Lang = req.cookies.get("lang")?.value === "en" ? "en" : "bn";
  const msg = (s: string) => tr(s, lang);
  try {
    const ip = getClientIp(req);
    if (rateLimited(ip)) {
      return NextResponse.json(
        { error: msg("খুব বেশি আপলোড। একটু পরে আবার চেষ্টা করুন।") },
        { status: 429 },
      );
    }

    const form = await req.formData();
    const file = form.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: msg("কোনো ফাইল পাওয়া যায়নি") }, { status: 400 });
    }
    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { error: msg("ছবি ২০০ কিলোবাইটের মধ্যে হতে হবে (১০০KB-এর কাছাকাছি রাখুন)") },
        { status: 400 },
      );
    }
    if (!file.type.startsWith("image/") || file.type === "image/svg+xml") {
      return NextResponse.json({ error: msg("শুধুমাত্র ছবি আপলোড করুন") }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const realType = detectImage(buffer);
    if (!realType) {
      return NextResponse.json({ error: msg("ফাইলটি বৈধ ছবি নয়") }, { status: 400 });
    }

    const b64 = buffer.toString("base64");
    const dataURI = `data:${realType};base64,${b64}`;

    // Force re-encode to JPEG (strips EXIF/GPS metadata + any embedded
    // payload) and crop to a fixed square. Filename is never trusted.
    const result = await cloudinary.uploader.upload(dataURI, {
      folder: "shantichakra/donors",
      allowed_formats: ["jpg", "png", "gif", "webp"],
      format: "jpg",
      use_filename: false,
      unique_filename: true,
      transformation: [
        { width: 400, height: 400, crop: "fill", gravity: "face", flags: "strip_profile" },
      ],
    });

    return NextResponse.json({ url: result.secure_url });
  } catch {
    // Generic error — never leak Cloudinary/stack details to the client.
    console.error("upload_failed");
    return NextResponse.json({ error: msg("ছবি আপলোডে সমস্যা হয়েছে") }, { status: 500 });
  }
}
