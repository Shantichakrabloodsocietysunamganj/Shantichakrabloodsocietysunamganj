import { describe, expect, it } from "vitest";
import {
  bdPhoneSchema,
  newsletterSchema,
  optionalBdPhoneSchema,
  zodErrors,
} from "./validation";

describe("Zod-backed shared form validation", () => {
  it("requires a phone value and retains the required message", () => {
    const result = bdPhoneSchema.safeParse(undefined);

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe("required");
    }
  });

  it("normalizes valid Bangladeshi phone numbers", () => {
    expect(bdPhoneSchema.parse("+8801712345678")).toBe("01712345678");
  });

  it("rejects invalid phone numbers", () => {
    expect(bdPhoneSchema.safeParse("017123").success).toBe(false);
  });

  it("preserves the optional-phone empty-value behavior", () => {
    expect(optionalBdPhoneSchema.parse("")).toBeNull();
    expect(optionalBdPhoneSchema.parse("01712345678")).toBe("01712345678");
  });

  it("maps schema issues to the form field key", () => {
    const result = newsletterSchema.safeParse({ email: "not-an-email" });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(zodErrors(result.error)).toEqual({ email: "invalid" });
    }
  });
});
