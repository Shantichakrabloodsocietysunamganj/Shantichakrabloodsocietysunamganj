import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * পাবলিক ফর্ম — লগইন না করা দর্শক লেখে, কিন্তু পড়তে পারে না।
 *
 * লাইভে যাচাই করা হয়েছে (২০২৬-১২-১২, transaction-এ ফিরিয়ে নিয়ে):
 *   • `contacts` / `volunteers` / `blood_requests`-এ `anon`-এর INSERT আছে,
 *     SELECT নেই — এটাই ইচ্ছাকৃত।
 *   • এই তিনটি insert-ই সফল হয়; শুধু `insert … returning` ব্যর্থ হয়,
 *     কারণ RETURNING-এ SELECT অনুমতি লাগে, যা `anon`-এর নেই।
 *
 * তাই নিয়মটা সরল: পাবলিক ফর্মের insert-এর পরে `.select()` জুড়লে ফর্ম
 * লগইন-ছাড়া দর্শকের কাছে নীরবে ভেঙে যাবে ("অনুরোধ পাঠানো যায়নি"), আর
 * ডেটাবেসের বার্তা বলবে `permission denied for table …`. কোড পড়ে এই ফাঁদ
 * ধরা কঠিন — তাই এখানে পাহারা দেওয়া হল।
 */

const SRC = join(process.cwd(), "src");

/** যে ফাইলগুলো লগইন-ছাড়া দর্শকের হয়ে লেখে। */
const PUBLIC_WRITERS = [
  "app/contact/ContactClient.tsx",
  "app/volunteer/VolunteerClient.tsx",
  "app/request-blood/RequestBloodClient.tsx",
];

/**
 * `insert({...})`-এর পরে সরাসরি `.select(` আছে কি না।
 * `await supabase.from("x").insert(y).select()` — এই ধরনটাই খুঁজছি;
 * মাঝখানে অন্য চেইন-কল থাকলে (`.insert(y).eq(...)`) সেটা এখানে আসবে না,
 * কারণ ওই ধরন public form-এ নেই।
 */
function insertWithSelect(src: string): string[] {
  const out: string[] = [];
  const pattern = /\.insert\(([\s\S]*?)\)\s*\.select\(/g;
  let m: RegExpExecArray | null;
  while ((m = pattern.exec(src))) {
    out.push(m[0].replace(/\s+/g, " ").slice(0, 120));
  }
  return out;
}

describe("public forms write without reading back", () => {
  for (const rel of PUBLIC_WRITERS) {
    it(`${rel} does not chain .select() onto .insert()`, () => {
      const src = readFileSync(join(SRC, rel), "utf8");
      expect(
        insertWithSelect(src),
        `${rel}: anon has INSERT but no SELECT — insert().select() returns 42501 and the form fails for signed-out visitors`,
      ).toEqual([]);
    });
  }

  it("the volunteer form still sends only the granted columns", () => {
    // volunteers-এ anon-এর কলাম-স্তরের INSERT: full_name, phone, email,
    // upazila, role — status/deleted_at নয় (phase8)। RLS নীতিও status =
    // 'active' ও deleted_at null দাবি করে।
    const src = readFileSync(join(SRC, "app/volunteer/VolunteerClient.tsx"), "utf8");
    const block = src.slice(src.indexOf('from("volunteers")'));
    const payload = block.slice(block.indexOf(".insert("), block.indexOf("});", block.indexOf(".insert(")));
    for (const column of ["full_name", "phone", "email", "upazila", "role"]) {
      expect(payload, `volunteer insert should send ${column}`).toContain(column);
    }
    expect(payload, "status is not granted to anon").not.toMatch(/\bstatus:/);
    expect(payload, "deleted_at is not granted to anon").not.toMatch(/\bdeleted_at:/);
  });

  it("the contact form sends only name/email/phone/message", () => {
    const src = readFileSync(join(SRC, "app/contact/ContactClient.tsx"), "utf8");
    const block = src.slice(src.indexOf('from("contacts")'));
    const payload = block.slice(0, block.indexOf("});"));
    expect(payload).toContain("name:");
    expect(payload).toContain("message:");
    expect(payload).not.toMatch(/\b(status|deleted_at|handled|read_at):/);
  });

  it("a blood request goes through the ownership RPC, keeping the token", () => {
    // create_blood_request_with_access(p_request jsonb, p_token text)
    // টোকেন ছাড়া insert করলে অনুরোধকারী নিজের অনুরোধ আর দেখতে/বদলাতে
    // পারতেন না — তাই fallback-এও টোকেন হারানো চলবে না।
    const src = readFileSync(join(SRC, "app/request-blood/RequestBloodClient.tsx"), "utf8");
    expect(src).toContain('rpc("create_blood_request_with_access"');
    expect(src).toMatch(/p_request:/);
    expect(src).toMatch(/p_token:/);
    expect(insertWithSelect(src)).toEqual([]);
  });
});
