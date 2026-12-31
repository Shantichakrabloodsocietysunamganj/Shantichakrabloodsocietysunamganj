import { describe, expect, it } from "vitest";
import {
  bioFor,
  cardImageUrl,
  groupByTier,
  initials,
  isActive,
  normalizeSocialUrl,
  orderedMembers,
  socialLinksFor,
  TIERS,
  tierOf,
  tierLabelKey,
  type CommitteeMember,
} from "./committee";

const member = (over: Partial<CommitteeMember>): CommitteeMember => ({
  id: over.id ?? over.name ?? "m",
  name: over.name ?? "সদস্য",
  role: over.role ?? "কার্যকরী সদস্য",
  ...over,
});

describe("tierOf — স্তর নির্ধারণ", () => {
  it("tier কলাম থাকলে সেটাই সত্য", () => {
    expect(tierOf(member({ tier: "advisor", category: "member", role: "সভাপতি" }))).toBe(
      "advisor",
    );
  });

  it("tier না থাকলে category দেখে অনুমান", () => {
    expect(tierOf(member({ category: "founder" }))).toBe("founder");
    expect(tierOf(member({ category: "advisor" }))).toBe("advisor");
  });

  it("সভাপতি ও সাধারণ সম্পাদক আলাদা স্তর — সহ-পদ নয়", () => {
    expect(tierOf(member({ role: "সভাপতি" }))).toBe("president");
    expect(tierOf(member({ role: "সাধারণ সম্পাদক" }))).toBe("secretary");
    // সহ-পদগুলো নিজ নিজ স্তরে থাকেন, জ্যেষ্ঠ স্তরে তোলা হয় না
    expect(tierOf(member({ role: "সিনিয়র সহ-সভাপতি" }))).toBe("executive");
    expect(tierOf(member({ role: "সহ-সাধারণ সম্পাদক" }))).toBe("executive");
    expect(tierOf(member({ role: "অর্থ সম্পাদক" }))).toBe("executive");
  });

  it("অচেনা tier মানে ফলব্যাক, ক্র্যাশ নয়", () => {
    expect(tierOf(member({ tier: "unknown-tier" }))).toBe("executive");
  });
});

describe("groupByTier — ক্রম ও ফাঁকা স্তর", () => {
  it("TIERS-এর ক্রমে সাজায়, খালি স্তর বাদ দেয়", () => {
    const list = [
      member({ id: "1", name: "ক", role: "কার্যকরী সদস্য", tier: "executive" }),
      member({ id: "2", name: "খ", role: "প্রতিষ্ঠাতা সদস্য", tier: "founder" }),
      member({ id: "3", name: "গ", role: "সভাপতি", tier: "president" }),
    ];
    const groups = groupByTier(list);
    expect(groups.map((g) => g.tier)).toEqual(["founder", "president", "executive"]);
    expect(groups.every((g) => g.people.length > 0)).toBe(true);
  });

  it("নিষ্ক্রিয় সদস্য পাবলিক তালিকায় আসে না", () => {
    const groups = groupByTier([
      member({ id: "a", name: "সক্রিয়", tier: "president", is_active: true }),
      member({ id: "b", name: "সাবেক", tier: "president", is_active: false }),
    ]);
    expect(groups[0].people.map((p) => p.name)).toEqual(["সক্রিয়"]);
    expect(isActive(member({ is_active: false }))).toBe(false);
    expect(isActive(member({}))).toBe(true);
  });

  it("একই স্তরে order ছোট আগে", () => {
    const groups = groupByTier([
      member({ id: "late", name: "খ", tier: "executive", order: 5 }),
      member({ id: "early", name: "ক", tier: "executive", order: 1 }),
    ]);
    expect(groups[0].people.map((p) => p.id)).toEqual(["early", "late"]);
  });

  it("orderedMembers পুরো তালিকা স্তর-ক্রমে দেয়", () => {
    const ordered = orderedMembers([
      member({ id: "x", role: "কার্যকরী সদস্য", tier: "executive" }),
      member({ id: "y", role: "প্রতিষ্ঠাতা", tier: "founder" }),
    ]);
    expect(ordered.map((p) => p.id)).toEqual(["y", "x"]);
  });
});

describe("তথ্য-সহায়ক", () => {
  it("tierLabelKey প্রতিটি স্তরের জন্য i18n কী দেয়", () => {
    for (const tier of TIERS) {
      expect(tierLabelKey(tier)).toBe(`committee.tier.${tier}`);
    }
  });

  it("bioFor ইংরেজিতে bio_en, না থাকলে বাংলা", () => {
    const both = member({ bio: "বাংলা", bio_en: "English" });
    expect(bioFor(both, "en")).toBe("English");
    expect(bioFor(both, "bn")).toBe("বাংলা");
    expect(bioFor(member({ bio: "শুধু বাংলা" }), "en")).toBe("শুধু বাংলা");
    expect(bioFor(member({}), "bn")).toBeNull();
  });

  it("initials — বাংলায় এক অক্ষর, লাতিনে দুই অক্ষর", () => {
    expect(initials("আবু সালেহ")).toBe("আ");
    expect(initials("রাহাত")).toBe("র");
    expect(initials("Rahat Ahmed")).toBe("RA");
    expect(initials("  ")).toBe("?");
  });

  it("cardImageUrl শুধু Cloudinary ঠিকানা বদলায়", () => {
    const cloud = "https://res.cloudinary.com/x/image/upload/v1/photo.jpg";
    expect(cardImageUrl(cloud)).toContain("f_auto,q_auto,w_480,c_fill,ar_4:5");
    // আগে থেকেই ট্রান্সফর্ম থাকলে হাত দিই না
    const already = "https://res.cloudinary.com/x/image/upload/f_auto,q_auto,w_300/photo.jpg";
    expect(cardImageUrl(already)).toBe(already);
    // অন্য ডোমেইন অপরিবর্তিত
    const other = "https://example.com/a.jpg";
    expect(cardImageUrl(other)).toBe(other);
    expect(cardImageUrl(null)).toBe("");
  });
});

describe("socialLinksFor / normalizeSocialUrl", () => {
  it("যে লিংক আছে শুধু সেগুলোই আসে, নির্দিষ্ট ক্রমে", () => {
    const list = socialLinksFor(
      member({
        socials: {
          youtube: "https://youtube.com/@scbs",
          facebook: "https://facebook.com/scbs",
          email: "info@example.com",
        },
      }),
    );
    expect(list.map((l) => l.kind)).toEqual(["facebook", "youtube", "email"]);
    expect(list[2].href).toBe("mailto:info@example.com");
  });

  it("কিছু না থাকলে খালি তালিকা (কার্ডে কোনো আইকন বসবে না)", () => {
    expect(socialLinksFor(member({ socials: {} }))).toEqual([]);
    expect(socialLinksFor(member({ socials: null }))).toEqual([]);
  });

  it("হ্যান্ডেল বা ডোমেইন লিখলেও ঠিকানা ঠিক হয়", () => {
    // শুধু হ্যান্ডেল — প্ল্যাটফর্মের নিজের ফরম্যাটে বসে
    expect(normalizeSocialUrl("facebook", "@scbs")).toBe("https://www.facebook.com/scbs");
    expect(normalizeSocialUrl("instagram", "scbs")).toBe("https://www.instagram.com/scbs");
    expect(normalizeSocialUrl("youtube", "@scbs")).toBe("https://www.youtube.com/@scbs");
    // স্কিম ছাড়া ডোমেইন
    expect(normalizeSocialUrl("facebook", "facebook.com/scbs")).toBe("https://facebook.com/scbs");
    // আগে থেকে ঠিকানা থাকলে হাত দিই না
    expect(normalizeSocialUrl("instagram", "https://www.instagram.com/scbs/")).toBe(
      "https://www.instagram.com/scbs/",
    );
  });

  it("খারাপ ইনপুট বাদ পড়ে — ডেটাবেস থেকে আসা লিংকে স্ক্রিপ্ট চলবে না", () => {
    expect(normalizeSocialUrl("facebook", "javascript:alert(1)")).toBeNull();
    expect(normalizeSocialUrl("facebook", "  ")).toBeNull();
    expect(normalizeSocialUrl("email", "not-an-email")).toBeNull();
    expect(normalizeSocialUrl("email", "mailto:ok@example.com")).toBe("mailto:ok@example.com");
  });
});

describe("tiktok / github", () => {
  it("ছয়টি লিংকই আসে ঠিক ক্রমে (ফেসবুক → … → ইমেইল)", () => {
    const list = socialLinksFor(
      member({
        socials: {
          github: "rahatahmedbd",
          tiktok: "@rahatvives",
          email: "info@example.com",
          facebook: "facebook.com/x",
          instagram: "@x",
          youtube: "@x",
        },
      }),
    );
    expect(list.map((l) => l.kind)).toEqual([
      "facebook",
      "instagram",
      "youtube",
      "tiktok",
      "github",
      "email",
    ]);
    expect(list[3].href).toBe("https://www.tiktok.com/@rahatvives");
    expect(list[4].href).toBe("https://github.com/rahatahmedbd");
  });

  it("পুরো ঠিকানা দিলে অপরিবর্তিত থাকে", () => {
    expect(normalizeSocialUrl("tiktok", "https://www.tiktok.com/@rahatvives")).toBe(
      "https://www.tiktok.com/@rahatvives",
    );
    expect(normalizeSocialUrl("github", "https://github.com/rahatahmedbd")).toBe(
      "https://github.com/rahatahmedbd",
    );
  });
});
