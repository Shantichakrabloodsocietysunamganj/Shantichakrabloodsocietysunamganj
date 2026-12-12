/** Choose only voices the browser identifies as local, never a different language. */
export function selectLocalVoice<T extends { lang: string; localService: boolean; voiceURI: string; name: string }>(
  voices: readonly T[], language: "bn" | "en", pinned = "",
): T | undefined {
  const matches = voices.filter((voice) => voice.localService && voice.lang.toLowerCase().startsWith(language));
  if (pinned) {
    const selected = matches.find((voice) => voice.voiceURI === pinned || voice.name === pinned);
    if (selected) return selected;
  }
  if (language === "bn") return matches.find((voice) => voice.lang.toLowerCase() === "bn-bd") ?? matches[0];
  return matches[0];
}
