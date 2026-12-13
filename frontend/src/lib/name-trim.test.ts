// =============================================================
//  নামের দুই পাশের ফাঁকা জায়গা
//
//  লাইভ ডেটায় ৬টি দাতা-সারিতে নাম ছিল `"Rahat Ahmed "`,
//  `" k.M.Hammad Ahmed "` — সেটি তালিকায় ও শংসাপত্রে অপরিচ্ছন্ন দেখাত,
//  আর ঠিক নাম দিয়ে সার্চ করলে সারিটা মিলত না।
//
//  `validation.ts`-এর `fullNameSchema` এখন ট্রিম করে, এবং শুধু ট্রিম করা
//  মানটির ওপরেই দৈর্ঘ্য যাচাই হয় — তাই `"      "` পাস করতে পারে না।
//  ডেটাবেসের দিকটা `supabase/tests/phase7-founder-decisions.sql` §৭ দেখে।
// =============================================================

import { describe, expect, it } from "vitest";
import { bloodRequestSchema, contactSchema, donorSchema, volunteerSchema } from "@/lib/validation";

const tomorrow = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
};

describe("person names are trimmed before they are stored", () => {
  it("trims a donor name with padding on both sides", () => {
    const parsed = donorSchema.safeParse({
      full_name: "  k.M.Hammad Ahmed  ",
      phone: "01838199693",
      blood_group: "B+",
      district: "সুনামগঞ্জ",
      upazila: "সুনামগঞ্জ সদর",
      is_available: true,
    });
    expect(parsed.success).toBe(true);
    expect(parsed.data?.full_name).toBe("k.M.Hammad Ahmed");
  });

  it("trims the patient and contact names of a blood request", () => {
    const parsed = bloodRequestSchema.safeParse({
      patient_name: " Robina ",
      blood_group: "A+",
      units_needed: 1,
      hospital: "Sodor Hospital",
      district: "সুনামগঞ্জ",
      upazila: "সুনামগঞ্জ সদর",
      needed_date: tomorrow(),
      contact_name: " Hbb  ",
      contact_phone: "01732590843",
      hemoglobin: "12",
    });
    expect(parsed.success).toBe(true);
    expect(parsed.data?.patient_name).toBe("Robina");
    expect(parsed.data?.contact_name).toBe("Hbb");
  });

  it("still trims on the contact and volunteer forms", () => {
    expect(
      contactSchema.parse({
        name: "  Rahat Ahmed  ",
        message: "রক্তদানে সাহায্য করতে চাই",
      }).name,
    ).toBe("Rahat Ahmed");
    expect(
      volunteerSchema.parse({
        full_name: "  আলী ওসমান ",
        phone: "01751050525",
        upazila: "সুনামগঞ্জ সদর",
      }).full_name,
    ).toBe("আলী ওসমান");
  });

  it("rejects a name that is only whitespace", () => {
    const parsed = donorSchema.safeParse({
      full_name: "        ",
      phone: "01838199693",
      blood_group: "B+",
      district: "সুনামগঞ্জ",
      upazila: "সুনামগঞ্জ সদর",
      is_available: true,
    });
    expect(parsed.success).toBe(false);
    expect(parsed.error?.issues[0]?.message).toBe("min");
  });

  it("rejects a name that is too short once trimmed", () => {
    const parsed = bloodRequestSchema.safeParse({
      patient_name: " A ",
      blood_group: "A+",
      units_needed: 1,
      hospital: "Sodor Hospital",
      district: "সুনামগঞ্জ",
      upazila: "সুনামগঞ্জ সদর",
      needed_date: tomorrow(),
      contact_name: "Hbb",
      contact_phone: "01732590843",
      hemoglobin: "12",
    });
    expect(parsed.success).toBe(false);
  });
});
