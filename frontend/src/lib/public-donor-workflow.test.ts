import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(process.cwd(), "..");
const migration = readFileSync(join(root, "supabase/phase6-14-public-directory-and-anonymous-phone-requests.sql"), "utf8");
const donorsClient = readFileSync(join(process.cwd(), "src/app/donors/DonorsClient.tsx"), "utf8");
const requestDialog = readFileSync(join(process.cwd(), "src/components/donors/DonorPhoneRequestDialog.tsx"), "utf8");
const statusPage = readFileSync(join(process.cwd(), "src/components/donors/DonorPhoneRequestStatus.tsx"), "utf8");
const donorCard = readFileSync(join(process.cwd(), "src/components/DonorCard.tsx"), "utf8");
const adminPage = readFileSync(join(process.cwd(), "src/app/admin/donor-requests/page.tsx"), "utf8");

describe("public donor directory and approval-gated contact flow", () => {
  it("lists active approved donors in a phone-free projection, regardless of old opt-in flag", () => {
    const view = migration.match(/create or replace view public\.public_donor_directory as([\s\S]*?);/i)?.[1] ?? "";
    expect(view).toMatch(/select id, full_name, blood_group, district, upazila/i);
    expect(view).toMatch(/from public\.donors/i);
    expect(view).toMatch(/approved is true/i);
    expect(view).toMatch(/deleted_at is null/i);
    expect(view).toMatch(/public_visible is true/i);
    expect(view).not.toMatch(/\bphone\b|\bnotes\b|user_id|\bage\b|\bgender\b|union_name|area|last_donation_date|is_available|is_verified/i);
    expect(migration).toMatch(/d\.public_visible is true/i);
    expect(donorsClient).toContain('.from("public_donor_directory")');
    expect(donorsClient).not.toContain('.from("public_donors")');
    expect(donorCard).not.toContain("/api/donors/");
    expect(donorCard).toContain("/donors?request=");
  });

  it("allows no-login requests, but keeps requester records private to permissioned review RPCs", () => {
    expect(migration).toMatch(/grant execute on function public\.submit_donor_phone_request\(uuid,text,text,text\) to anon, authenticated/i);
    expect(migration).toMatch(/revoke all on public\.donor_phone_requests from public, anon, authenticated/i);
    expect(migration).toMatch(/if not public\.has_permission\('donor\.contact\.requests\.manage', null\)/i);
    expect(migration).toMatch(/encode\(extensions\.digest\(v_token,'sha256'\),'hex'\)/i);
    expect(requestDialog).toContain("submit_donor_phone_request");
    expect(requestDialog).toContain("useFocusTrap");
    expect(requestDialog).toContain('aria-modal="true"');
    expect(requestDialog).toContain("/donor-contact#token=");
    expect(statusPage).toContain("get_donor_phone_request_status");
    expect(statusPage).toContain("history.replaceState");
  });

  it("only a designated review decision reveals the number, and access expires", () => {
    expect(migration).toMatch(/access_expires_at=case when p_approve then now\(\)\+interval '7 days'/i);
    expect(migration).toMatch(/if v_req\.status='approved' and v_req\.access_expires_at > now\(\) then/i);
    expect(migration).toMatch(/donor_phone_request_reveal/i);
    expect(adminPage).toContain("review_donor_phone_request");
    expect(adminPage).toContain("set_donor_request_reviewer");
    expect(adminPage).toContain("called the requester offline");
    expect(migration).toMatch(/prune_donor_phone_requests\(90\)/i);
    expect(migration).toMatch(/grant execute on function public\.prune_donor_phone_requests\(integer\) to service_role/i);
    expect(migration).toMatch(/'pruned_donor_phone_requests'/i);
  });
});
