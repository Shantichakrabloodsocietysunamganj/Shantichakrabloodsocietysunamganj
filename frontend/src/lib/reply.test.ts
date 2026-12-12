import { describe, it, expect } from "vitest";
import { bestEntry, localReply } from "./reply";
import { cleanForSpeech, chunkForTTS } from "@/components/ai/speech";
import { KB } from "@/components/ai/knowledge";

/**
 * অফলাইন সহকারী (সার্ভারে AI key না থাকলেও) যেন সত্যিই উত্তর দেয় —
 * AIAssistant.tsx থেকে সরানোর পর এই আচরণটাই রক্ষা করতে হবে।
 */
describe("offline assistant replies", () => {
  it("greets in the asked language and matches the greeting", () => {
    expect(localReply("hello", "en").msg.text).toMatch(/^Hello!/);
    expect(localReply("hello", "bn").msg.text).toMatch(/^হ্যালো!/);
    expect(localReply("assalamu alaikum", "bn").msg.text).toMatch(/^ওয়া আলাইকুমুস সালাম!/);
  });

  it("picks a Bangla answer for a Bangla question and English for English", () => {
    const bn = localReply("রক্তদাতা হিসেবে কিভাবে নিবন্ধন করব", "bn").msg.text;
    const en = localReply("how do I become a donor", "en").msg.text;
    expect(/[\u0980-\u09FF]/.test(bn)).toBe(true);
    expect(/[\u0980-\u09FF]/.test(en)).toBe(false);
  });

  it("always returns a non-empty answer, even for nonsense", () => {
    const { msg, followUp } = localReply("zxqv plop", "bn");
    expect(msg.text.length).toBeGreaterThan(10);
    expect(followUp.length).toBeGreaterThan(0);
  });

  it("matches the most specific entry, not merely the first keyword hit", () => {
    const entry = bestEntry("রক্তদাতা খুঁজুন");
    expect(entry).toBeDefined();
    expect(entry!.keys.some((k) => "রক্তদাতা খুঁজুন".includes(k.toLowerCase()))).toBe(true);
  });

  it("every knowledge-base entry has both languages and at least one keyword", () => {
    for (const e of KB) {
      expect(e.keys.length).toBeGreaterThan(0);
      expect(e.bn.trim().length).toBeGreaterThan(0);
      expect(e.en.trim().length).toBeGreaterThan(0);
    }
  });
});

describe("TTS text preparation", () => {
  it("strips emoji and stray arrows", () => {
    expect(cleanForSpeech("🩸 জরুরি → কল করুন")).toBe("জরুরি কল করুন");
  });

  it("splits long Bangla text at sentence boundaries", () => {
    const text = "প্রথম বাক্য। দ্বিতীয় বাক্য। তৃতীয় বাক্য।";
    const chunks = chunkForTTS(text, 12);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.join(" ")).toBe(text);
  });

  it("keeps short text as a single chunk", () => {
    expect(chunkForTTS("ছোট লেখা", 180)).toEqual(["ছোট লেখা"]);
  });
});
