import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { KB } from "@/components/ai/knowledge";
import { SERVICES } from "@/data/services";

const file = (path: string) => readFileSync(path, "utf8");

describe("audited safety regressions", () => {
  it("does not route public registration through the staff-only upload endpoint", () => {
    expect(file("src/app/become-donor/BecomeDonorClient.tsx")).not.toContain('fetch("/api/upload"');
    expect(file("src/app/become-donor/DonorFormFields.tsx")).not.toContain('id="donor-photo"');
    expect(file("src/app/api/upload/route.ts")).toContain("isStaffRole");
  });
  it("does not promise public donor phone numbers or guaranteed eligibility", () => {
    const answers = KB.flatMap((entry) => [entry.bn, entry.en]).join("\n");
    expect(answers).not.toMatch(/90-day eligibility|Auto-eligible|প্রস্তুত দাতা খুঁজুন। সরাসরি কল/);
    expect(SERVICES.find((service) => service.id === "donors")?.descEn).not.toMatch(/call directly/i);
  });
  it("checks certificate queries before presenting totals", () => {
    const src = file("src/app/certificate/page.tsx");
    expect(src).toContain("if (donorError) throw donorError");
    expect(src).toContain("if (donationsError) throw donationsError");
    expect(src).toContain('role="alert"');
  });
  it("does not put chat text into a third-party TTS URL and declares voice input policy", () => {
    const src = file("src/components/AIAssistant.tsx");
    expect(src).not.toContain("translate.google.com/translate_tts");
    expect(src).not.toContain("new Audio(");
    expect(src).toContain("SpeechSynthesisUtterance");
    expect(src).toContain("browser provider");
    expect(file("next.config.mjs")).toContain("microphone=(self)");
  });
});
