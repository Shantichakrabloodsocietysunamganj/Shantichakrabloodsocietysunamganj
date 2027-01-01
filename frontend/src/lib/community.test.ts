import { describe, expect, it } from "vitest";
import {
  availabilityLabel,
  categoryLabel,
  escapeIlikePattern,
  isPostCategory,
  participationKindLabel,
  participationStatusLabel,
  requestResponseStatusLabel,
  threadRootId,
  validatePostDraft,
  type CommunityComment,
} from "./community";

describe("community categories", () => {
  it("accepts exactly the eight blood-only categories", () => {
    expect(isPostCategory("blood_needed")).toBe(true);
    expect(isPostCategory("emergency_blood_request")).toBe(true);
    expect(isPostCategory("organization_announcement")).toBe(true);
    expect(isPostCategory("general_chat")).toBe(false);
    expect(isPostCategory(null)).toBe(false);
  });

  it("labels categories in both languages", () => {
    expect(categoryLabel("blood_donated", "bn")).toBe("রক্ত দান করেছেন");
    expect(categoryLabel("blood_donated", "en")).toBe("Blood Donated");
    expect(availabilityLabel("not_donating", "en")).toBe("Not Currently Donating");
  });
});

describe("validatePostDraft", () => {
  const base = { category: "awareness", content: "রক্ত দিন", imageUrls: [] as string[], bloodGroup: null };

  it("accepts a minimal valid draft", () => {
    expect(validatePostDraft(base)).toBeNull();
  });

  it("rejects empty and over-long content", () => {
    expect(validatePostDraft({ ...base, content: "   " })).toBe("content");
    expect(validatePostDraft({ ...base, content: "x".repeat(5001) })).toBe("content");
  });

  it("rejects unknown category, bad blood group and too many/invalid photos", () => {
    expect(validatePostDraft({ ...base, category: "news" })).toBe("category");
    expect(validatePostDraft({ ...base, bloodGroup: "Z+" })).toBe("bloodGroup");
    expect(
      validatePostDraft({ ...base, imageUrls: Array(5).fill("https://example.invalid/a.jpg") }),
    ).toBe("images");
    expect(validatePostDraft({ ...base, imageUrls: ["javascript:alert(1)"] })).toBe("images");
  });
});

describe("threadRootId", () => {
  const c = (id: string, parent_id: string | null): CommunityComment =>
    ({
      id,
      parent_id,
      post_id: "p1",
      author_id: "u1",
      body: "x",
      created_at: "",
      updated_at: "",
      deleted_at: null,
      author_name: "A",
      author_avatar_url: null,
      author_blood_group: null,
      author_is_verified_donor: false,
    }) as CommunityComment;

  it("keeps nested replies under their top-level comment", () => {
    const comments = [c("a", null), c("b", "a"), c("d", "b")];
    const byId = new Map(comments.map((x) => [x.id, x]));
    expect(threadRootId(comments[2], byId)).toBe("a");
    expect(threadRootId(comments[0], byId)).toBe("a");
  });

  it("is safe against parent cycles", () => {
    const comments = [c("a", "b"), c("b", "a")];
    const byId = new Map(comments.map((x) => [x.id, x]));
    expect(["a", "b"]).toContain(threadRootId(comments[0], byId));
  });
});

describe("request response status labels (phase20)", () => {
  it("labels every lifecycle state in both languages", () => {
    expect(requestResponseStatusLabel("interested", "bn")).toBe("সাড়া দিয়েছেন");
    expect(requestResponseStatusLabel("interested", "en")).toBe("Responded");
    expect(requestResponseStatusLabel("contact_requested", "en")).toBe("Contact requested");
    expect(requestResponseStatusLabel("confirmed", "bn")).toBe("নিশ্চিত করা হয়েছে");
    expect(requestResponseStatusLabel("declined", "en")).toBe("Not taken");
    expect(requestResponseStatusLabel("withdrawn", "bn")).toBe("প্রত্যাহার করেছেন");
  });

  it("falls back to the raw value for unknown statuses", () => {
    expect(requestResponseStatusLabel("something", "en")).toBe("something");
    expect(requestResponseStatusLabel(null, "bn")).toBe("");
  });
});

describe("escapeIlikePattern", () => {
  it("escapes LIKE wildcards so user search stays literal", () => {
    expect(escapeIlikePattern("50%")).toBe("50\\%");
    expect(escapeIlikePattern("a_b")).toBe("a\\_b");
    expect(escapeIlikePattern("a\\b")).toBe("a\\\\b");
    expect(escapeIlikePattern("plain text")).toBe("plain text");
  });
});

describe("campaign participation labels (phase21)", () => {
  it("labels statuses and kinds in both languages", () => {
    expect(participationStatusLabel("registered", "bn")).toBe("নিবন্ধিত");
    expect(participationStatusLabel("attended", "en")).toBe("Attended");
    expect(participationStatusLabel("cancelled", "bn")).toBe("বাতিল করেছেন");
    expect(participationKindLabel("donor", "en")).toBe("Donor");
    expect(participationKindLabel("volunteer", "bn")).toBe("স্বেচ্ছাসেবক");
    expect(participationStatusLabel(null, "en")).toBe("");
  });
});
