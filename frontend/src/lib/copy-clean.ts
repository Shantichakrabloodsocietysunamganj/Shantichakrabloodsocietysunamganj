/**
 * Emoji stripping at the render boundary.
 *
 * The Bangla copy was authored with decorative emoji baked into the strings
 * (`"🩸 ব্লাড ব্যাংক"`, `"📞 কল করুন"`). They render as a different picture on
 * every OS, can't take on the text colour, and made a serious public-service
 * site read as a hobby project.
 *
 * Fixing 400+ strings by hand would mean editing every dictionary key — and
 * a key that no longer matches its call site silently loses its translation.
 * So the keys stay as they are and the *output* is cleaned instead:
 * `tr()` returns the same lookup result with decoration removed. Icons now
 * come from lucide (`<ServiceIcon />`), where they scale and inherit colour.
 *
 * What stays:
 *   • ✓ ✕ ✗ — in comparison tables these carry the answer, not decoration
 *   • typographic arrows (`→`, `←`) — not emoji, not decoration
 *   • ZWJ sequences and variation selectors are removed together so no
 *     stray `️` (U+FE0F) is left behind
 */

/** Pictographic ranges only — deliberately excludes arrows and dingbats like ✓✕. */
const EMOJI = new RegExp(
  [
    "[\\u{1F000}-\\u{1F0FF}]", // mahjong / cards
    "[\\u{1F100}-\\u{1F1FF}]", // enclosed alphanumerics, flags
    "[\\u{1F200}-\\u{1F2FF}]", // enclosed ideographs
    "[\\u{1F300}-\\u{1FAFF}]", // symbols, pictographs, emoticons, transport…
    "[\\u{2600}-\\u{26FF}]", // misc symbols (☎ ⚠ ⚖ 🚨-adjacent)
    "(?![\\u2713\\u2715\\u2717])[\\u{2700}-\\u{27BF}]", // dingbats, minus ✓ ✕ ✗
    "[\\u{2B00}-\\u{2BFF}]", // ⬛ ⭐
    "[\\u{2049}\\u{203C}]", // ‼ ⁉
    "[\\u{FE0F}\\u{200D}]", // variation selector-16, ZWJ
  ].join("|"),
  "gu",
);

/** True when the string contains at least one pictographic emoji. */
export function hasEmoji(text: string): boolean {
  return EMOJI.test(text);
}

/**
 * Remove decorative emoji and tidy the whitespace they leave behind.
 *
 * `"🚨 জরুরি রক্ত? দ্রুত করুন:"` → `"জরুরি রক্ত? দ্রুত করুন:"`
 * `"ধন্যবাদ! 🙌"`               → `"ধন্যবাদ!"`
 * `"✅ সক্রিয়"`                 → `"✅ সক্রিয়"` (kept, see note above)
 */
export function stripEmoji(text: string): string {
  if (!text || !EMOJI.test(text)) return text;
  // reset lastIndex: the regex is /g and `test` moved it
  EMOJI.lastIndex = 0;
  return text
    .replace(EMOJI, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/[ \t]+([.,!?।:;])/g, "$1")
    .replace(/[ \t]+$/gm, "")
    .trim();
}
