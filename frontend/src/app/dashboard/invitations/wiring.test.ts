import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * পর্দা ও নিয়মের সংযোগ।
 *
 * পদ-সীমার নিয়মগুলো এখন `lib/roles.ts`-এ এবং সেগুলোর নিজস্ব পরীক্ষা আছে।
 * কিন্তু পরীক্ষা পাশ করেও পর্দা যদি ওই ফাংশনগুলো আর না ডাকে, ব্যবহারকারী
 * কিছুই দেখবেন না — অথচ সব সবুজ। এই ফাইলটি সেই ফাঁকটুকু ধরে রাখে: পর্দাটি
 * সত্যিই আসন-সংখ্যা আনে, নিয়ম মেনে অপশন বানায়, আর পাঠানোর আগেই আটকায়।
 *
 * এটি ব্রাউজার চালায় না (সেটি এখনো হাতে দেখার কাজ), কিন্তু "কোন ডেটা
 * কোথায় যাচ্ছে" তা নিশ্চিত করে।
 */

const PAGE = join(process.cwd(), "src/app/dashboard/invitations/page.tsx");
const src = readFileSync(PAGE, "utf8");

describe("the invitations page is actually wired to the seat rules", () => {
  it("loads the staff seat data", () => {
    expect(src).toContain('rpc("get_staff_permissions")');
    expect(src).toContain("SeatOccupant");
    expect(src).toContain("setPeople");
  });

  it("builds the dropdown from the shared rule, not inline JSX logic", () => {
    expect(src).toContain("roleOptions as roleOptionsFor");
    expect(src).toContain("roleOptionsFor(allowedRoles, people, lang)");
    // পুরোনো ভেতরে-লেখা হিসাব ফিরে এলে ধরবে
    expect(src).not.toMatch(/const roleOptions = allowedRoles\.map/);
  });

  it("refuses a full seat before calling the RPC", () => {
    const guard = src.indexOf("invitationBlocker(form.role, people)");
    const rpc = src.indexOf('rpc("create_invitation"');
    expect(guard).toBeGreaterThan(-1);
    expect(rpc).toBeGreaterThan(-1);
    // আটকানোটি আমন্ত্রণ তৈরির **আগে** থাকতে হবে
    expect(guard).toBeLessThan(rpc);
  });

  it("disables the option and shows why", () => {
    expect(src).toMatch(/disabled=\{full\}/);
    expect(src).toContain("{suffix}");
  });

  it("still works when the seat RPC fails", () => {
    // ব্যর্থ হলে খালি তালিকা — পর্দা ভাঙে না, কোনো পদ অকারণে নিষ্ক্রিয় হয় না
    expect(src).toMatch(/if \(!staff\.error\)/);
    expect(src).toContain("setPeople([])");
  });
});
