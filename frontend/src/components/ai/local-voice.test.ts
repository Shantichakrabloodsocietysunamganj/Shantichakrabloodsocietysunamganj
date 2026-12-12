import { describe, it, expect } from "vitest";
import { selectLocalVoice } from "./local-voice";

const voice = (lang: string, localService: boolean, voiceURI: string) => ({
  lang, localService, voiceURI, name: voiceURI,
});

describe("local voice privacy", () => {
  it("prefers Bangladeshi Bengali among local voices", () => {
    const voices = [voice("bn-IN", true, "bn-in"), voice("bn-BD", false, "remote"), voice("bn-BD", true, "bn-bd")];
    expect(selectLocalVoice(voices, "bn")?.voiceURI).toBe("bn-bd");
  });
  it("never falls back to a remote voice or the wrong language", () => {
    expect(selectLocalVoice([voice("bn-BD", false, "remote"), voice("en-US", true, "en")], "bn")).toBeUndefined();
  });
  it("honours only a pinned local voice of the requested language", () => {
    const voices = [voice("en-US", true, "en"), voice("en-GB", false, "remote"), voice("bn-BD", true, "bn")];
    expect(selectLocalVoice(voices, "en", "remote")?.voiceURI).toBe("en");
    expect(selectLocalVoice(voices, "bn", "en")?.voiceURI).toBe("bn");
  });
});
