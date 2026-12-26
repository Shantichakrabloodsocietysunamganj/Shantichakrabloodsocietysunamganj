import { describe, expect, it, vi } from "vitest";
import {
  REQUEST_DRAFT_KEY,
  clearRequestDraft,
  pickRequestDraft,
  readRequestDraft,
  writeRequestDraft,
} from "./requestDraft";

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
    dump: () => Object.fromEntries(data),
  };
}

describe("request draft", () => {
  it("keeps only safe preferences and never the patient's name or phone", () => {
    const draft = pickRequestDraft({
      blood_group: "O+",
      units_needed: 2,
      district: "সুনামগঞ্জ",
      upazila: "সদর",
      hospital: "সদর হাসপাতাল",
      needed_date: "2026-12-27",
      patient_name: "Rahim",
      contact_name: "Karim",
      contact_phone: "01700000000",
      message: "private note",
    });
    expect(draft).toEqual({
      blood_group: "O+",
      units_needed: "2",
      district: "সুনামগঞ্জ",
      upazila: "সদর",
      hospital: "সদর হাসপাতাল",
      needed_date: "2026-12-27",
    });
    expect(JSON.stringify(draft)).not.toContain("Rahim");
    expect(JSON.stringify(draft)).not.toContain("017");
  });

  it("ignores out-of-range or malformed values on read", () => {
    const storage = memoryStorage({
      [REQUEST_DRAFT_KEY]: JSON.stringify({
        blood_group: "XX",
        units_needed: "99",
        needed_date: "27-12-2026",
        district: "সুনামগঞ্জ",
        hospital: "x".repeat(500),
        extra: "never",
      }),
    });
    expect(readRequestDraft(storage)).toEqual({ district: "সুনামগঞ্জ" });
  });

  it("round-trips through storage and can be cleared", () => {
    const storage = memoryStorage();
    writeRequestDraft(storage, { blood_group: "A-", units_needed: "3" });
    expect(readRequestDraft(storage)).toEqual({ blood_group: "A-", units_needed: "3" });
    clearRequestDraft(storage);
    expect(storage.getItem(REQUEST_DRAFT_KEY)).toBeNull();
  });

  it("survives blocked storage without throwing", () => {
    const blocked = {
      getItem: vi.fn(() => { throw new Error("denied"); }),
      setItem: vi.fn(() => { throw new Error("denied"); }),
      removeItem: vi.fn(() => { throw new Error("denied"); }),
    };
    expect(() => writeRequestDraft(blocked, { blood_group: "O+" })).not.toThrow();
    expect(readRequestDraft(blocked)).toBeNull();
    expect(() => clearRequestDraft(blocked)).not.toThrow();
  });
});
