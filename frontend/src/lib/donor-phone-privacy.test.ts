import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * দাতা ও রোগীর ফোন নম্বর — মানুষের ব্যক্তিগত তথ্য।
 *
 * প্রতিষ্ঠাতার নিয়ম (২০২৬-১২-১২): "দাতার তালিকা পাবলিক, কিন্তু দাতার ফোন
 * নম্বর পাবলিক নয়। নম্বর দেখতে পারবে সংগঠনের অনুমতিপ্রাপ্ত লোক।"
 *
 * এই ফাইলটি ডেটাবেস ছাড়াই SQL আর কোড পড়ে সেই নিয়ম পাহারা দেয়। ১২
 * ডিসেম্বর ২০২৬-এ লাইভে যা পাওয়া গিয়েছিল:
 *
 *   • `blood_requests`-এ `for select using (true)` নীতি — লগইন না করা যে কেউ
 *     রোগীর পরিবারের ফোন পড়তে পারত (প্রমাণ: একটি অসম্পর্কিত `authenticated`
 *     অ্যাকাউন্ট ৪টি `contact_phone` পড়েছিল; নীতিটি সরানোর পর ০)।
 *   • `volunteers`-এ "Public volunteers read" — যেকোনো লগইন-করা অ্যাকাউন্ট
 *     স্বেচ্ছাসেবকদের ফোন পড়তে পারত।
 *   • `contacts.phone`-এ `anon`-এর SELECT গ্র্যান্ট।
 *
 * নিয়ম ভাঙলে এই পরীক্ষা লাল হবে, ডেটাবেসে ঢোকার আগেই।
 */

const ROOT = join(process.cwd(), "..");
const PHASE9 = readFileSync(join(ROOT, "supabase", "phase9-contact-privacy.sql"), "utf8");
const PHASE4 = readFileSync(
  join(ROOT, "supabase", "phase4-public-ledger-permissions.sql"),
  "utf8",
);
const FRONTEND = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

/** মন্তব্য বাদ — যাতে ব্যাখ্যার লেখা পরীক্ষায় গোনা না হয়। */
const sql = PHASE9.replace(/--[^\n]*/g, " ");

describe("phone numbers stay with the society, never with the public", () => {
  it("removes the 'anyone may read' policy on blood requests", () => {
    expect(sql).toMatch(
      /drop policy if exists "Public can view blood requests" on public\.blood_requests/i,
    );
    // বেস-টেবিল আর `using (true)` দিয়ে পড়া যাবে না
    expect(sql).not.toMatch(/for select\s+using\s*\(\s*true\s*\)/i);
    // পাবলিক ফর্মের INSERT আগের মতোই থাকবে
    expect(sql).toMatch(
      /create policy "Anyone can post blood request"[\s\S]*?for insert[\s\S]*?with check \(true\)/i,
    );
  });

  it("scopes volunteer reads to staff, not to every signed-in account", () => {
    expect(sql).toMatch(/drop policy if exists "Public volunteers read" on public\.volunteers/i);
    expect(sql).toMatch(
      /create policy "Staff volunteers read"[\s\S]*?on public\.volunteers for select[\s\S]*?using \(public\.is_staff\(\)\)/i,
    );
    expect(sql).toMatch(/revoke select on public\.volunteers from anon/i);
  });

  it("takes away the anonymous read on the contact inbox", () => {
    expect(sql).toMatch(/revoke select on public\.contacts from anon/i);
  });

  it("keeps the public donor view free of phone numbers", () => {
    // শেষবার ভিউটি phase4-এ তৈরি — সেখানে phone কলাম নেই।
    const view = PHASE4.match(
      /create view public\.public_donors as([\s\S]*?)from public\.donors/i,
    );
    expect(view, "public_donors view definition not found").toBeTruthy();
    expect(view![1].toLowerCase()).not.toContain("phone");
    expect(view![1]).toContain("full_name");
    expect(view![1]).toContain("blood_group");
  });

  it("only reveals a number through the audited, permission-checked RPC", () => {
    // দাতার নম্বর দেখার একমাত্র পথ
    const rpc = readFileSync(join(ROOT, "supabase", "phase4-public-ledger-permissions.sql"), "utf8");
    expect(rpc).toMatch(/create or replace function public\.get_donor_contact/i);
    expect(rpc).toMatch(/has_permission\('donor\.contact\.read'/i);
    // প্রতিটি নম্বর-খোঁজ লেখা হয় — কে, কখন, কোন চ্যানেলে
    expect(rpc).toMatch(/insert into public\.donor_contact_events/i);

    const route = FRONTEND("src/app/api/donors/[id]/contact/route.ts");
    expect(route).toContain('rpc("get_donor_contact"');
    // ৪২৫০১ = অনুমতি নেই → ৪০১, কাঁচা ডেটাবেস বার্তা নয়
    expect(route).toContain("42501");
    expect(route).toContain("contactFailure");
  });

  it("never selects the donor phone column in public pages", () => {
    for (const file of [
      "src/app/api/chat/chat-core.ts",
      "src/components/ai/knowledge.ts",
    ]) {
      const source = FRONTEND(file);
      // AI-কে দেওয়া নির্দেশনাতেও প্রতিশ্রুতি থাকতে হবে: নম্বর প্রকাশ্যে নয়
      expect(source, file).toMatch(/phone numbers are never shown publicly|ফোন নম্বর প্রকাশ্যে থাকে না/);
    }

    // QR-পাতায় ফোন কলামই নেই (লেখায় "ফোন নয়" বলা আছে, তাই কেবল select দেখি)
    const donorPage = FRONTEND("src/app/donor/[id]/page.tsx");
    for (const select of donorPage.matchAll(/\.select\(\s*"([^"]*)"/g)) {
      expect(select[1], "donor/[id] must not select a phone column").not.toContain("phone");
    }
  });

  it("public donor listings read only the safe projection", () => {
    for (const file of [
      "src/app/donors/DonorsClient.tsx",
      "src/app/page.tsx",
      "src/components/home/Leaderboard.tsx",
    ]) {
      const source = FRONTEND(file);
      expect(source, file).toMatch(/public_donors|public_donor_directory/);
    }
    // তালিকার নির্বাচিত কলামে ফোন নেই
    const client = FRONTEND("src/app/donors/DonorsClient.tsx");
    const fields = client.match(/PUBLIC_DONOR_FIELDS\s*=\s*"([^"]+)"/);
    expect(fields, "PUBLIC_DONOR_FIELDS not found").toBeTruthy();
    expect(fields![1]).not.toContain("phone");
  });
});
