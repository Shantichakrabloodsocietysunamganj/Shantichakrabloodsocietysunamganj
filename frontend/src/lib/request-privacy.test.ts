import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(process.cwd(), "..", "supabase");
const PUBLIC_REQUEST_COLUMNS = [
  "id",
  "patient_name",
  "blood_group",
  "units_needed",
  "hospital",
  "district",
  "upazila",
  "needed_date",
  "contact_name",
  "message",
  "blood_component",
  "request_type",
  "status",
  "created_at",
];
const PRIVATE_REQUEST_COLUMNS = [
  "contact_phone",
  "hemoglobin",
  "disease",
  "patient_age",
  "patient_gender",
  "requested_by",
];
const PUBLIC_FEED_CONSUMERS = [
  "src/lib/useLiveRequests.ts",
  "src/app/page.tsx",
  "src/app/requests/[id]/page.tsx",
  "src/app/track/TrackClient.tsx",
  "src/components/home/ActivityFeed.tsx",
  "src/components/LiveRequestAlert.tsx",
  "src/components/EmergencyBanner.tsx",
  "src/components/RequesterFollowUp.tsx",
];

function readSql(name: string) {
  return readFileSync(join(ROOT, name), "utf8");
}

function readSource(name: string) {
  return readFileSync(join(process.cwd(), name), "utf8");
}

function publicRequestViewColumns(sql: string) {
  const view = sql.match(
    /create(?:\s+or\s+replace)?\s+view\s+public\.public_blood_requests\s+as\s+select([\s\S]*?)\s+from\s+public\.blood_requests/i,
  );
  if (!view) throw new Error("public_blood_requests view definition not found");
  return view[1]
    .split(",")
    .map((column) => column.trim().replace(/\s+/g, " ").toLowerCase());
}

describe("public request privacy contract (repository SQL, not live DB proof)", () => {
  it("keeps the initial and hardened view definitions on the explicit public allowlist", () => {
    for (const migration of ["donor-privacy.sql", "phase2-privacy.sql"]) {
      const sql = readSql(migration);
      const columns = publicRequestViewColumns(sql);
      expect(columns, migration).toEqual(PUBLIC_REQUEST_COLUMNS);
      for (const privateColumn of PRIVATE_REQUEST_COLUMNS) {
        expect(columns, `${migration} must not expose ${privateColumn}`).not.toContain(
          privateColumn,
        );
      }
    }
  });

  it("revokes anonymous base-table reads and scopes authenticated reads", () => {
    const privacy = readSql("phase2-privacy.sql");
    expect(privacy).toMatch(
      /revoke\s+select\s+on\s+public\.blood_requests\s+from\s+anon/i,
    );
    expect(privacy).toMatch(
      /create\s+policy\s+"Own or staff request read"\s+on\s+public\.blood_requests\s+for\s+select\s+using\s*\(\s*requested_by\s*=\s*auth\.uid\(\)\s+or\s+public\.is_staff\(\)\s*\)/i,
    );
  });

  it("grants public roles select-only access to the projection", () => {
    const hardening = readSql("phase5-privilege-hardening.sql");
    expect(hardening).toMatch(
      /revoke\s+insert,\s*update,\s*delete,\s*truncate,\s*references,\s*trigger\s+on\s+public\.public_blood_requests\s+from\s+anon,\s*authenticated/i,
    );
    expect(hardening).toMatch(
      /grant\s+select\s+on\s+public\.public_blood_requests\s+to\s+anon,\s*authenticated/i,
    );
  });

  it("routes browser-facing request feeds through the public projection", () => {
    for (const file of PUBLIC_FEED_CONSUMERS) {
      const source = readSource(file);
      expect(source, file).toContain('.from("public_blood_requests")');
      expect(source, file).not.toContain('.from("blood_requests")');
    }
  });

  it("warns in plain language that names and notes are public", () => {
    // আগের সংস্করণে এখানে "single-part names may appear in full" /
    // "not been independently verified" খোঁজা হতো — অর্থাৎ লেখাটা
    // প্রমাণের ভাষায় লেখা ছিল, পাঠকের ভাষায় নয়। এখন আসল প্রতিশ্রুতিটাই
    // পরীক্ষা করা হয়: রোগীর নাম, যোগাযোগকারীর নাম ও নোট প্রকাশ্য,
    // আর নোটে ফোন নম্বর দেওয়া যাবে না।
    for (const file of [
      "src/app/privacy/page.tsx",
      "src/app/request-blood/RequestBloodClient.tsx",
    ]) {
      const source = readSource(file);
      expect(source, file).toContain("patient's name");
      expect(source, file).toContain("the contact name and your note");
      expect(source, file).toContain("never put phone numbers");
    }
  });
});
