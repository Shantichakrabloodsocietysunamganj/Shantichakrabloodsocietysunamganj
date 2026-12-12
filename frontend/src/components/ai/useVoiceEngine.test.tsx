// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import { useVoiceEngine } from "./useVoiceEngine";

const voices = [
  { name: "Remote", voiceURI: "remote", lang: "en-US", localService: false },
  { name: "Local", voiceURI: "local", lang: "en-US", localService: true },
  { name: "বাংলা", voiceURI: "bn", lang: "bn-BD", localService: true },
] as SpeechSynthesisVoice[];

describe("useVoiceEngine", () => {
  const synth = { getVoices: vi.fn(() => voices), addEventListener: vi.fn(), removeEventListener: vi.fn() };
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    Object.defineProperty(window, "speechSynthesis", { configurable: true, value: synth });
  });
  afterEach(cleanup);
  it("loads local matching voices and responds to language and pin changes", () => {
    const { result, rerender, unmount } = renderHook(({ en }) => useVoiceEngine({ en }), { initialProps: { en: true } });
    expect(result.current.englishVoices.map((v) => v.voiceURI)).toEqual(["local"]);
    act(() => result.current.pinVoice("local"));
    expect(localStorage.getItem("shanti-voice-en")).toBe("local");
    rerender({ en: false });
    expect(result.current.voice?.voiceURI).toBe("bn");
    unmount();
    expect(synth.removeEventListener).toHaveBeenCalledWith("voiceschanged", expect.any(Function));
  });
  it("does not use a previously pinned remote voice", () => {
    localStorage.setItem("shanti-voice-en", "remote");
    const { result } = renderHook(() => useVoiceEngine({ en: true }));
    expect(result.current.voice?.voiceURI).toBe("local");
  });
});
