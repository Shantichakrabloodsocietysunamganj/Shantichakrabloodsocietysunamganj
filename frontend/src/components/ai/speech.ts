// =====================================================================
//  ভয়েসের জন্য লেখা পরিষ্কার করা ও বাক্যে ভাগ করা।
//
//  Google Translate TTS একবারে ১৮০ অক্ষরের বেশি পড়ে না, তাই বাক্য ধরে
//  ভাগ করা হয় — বাংলা দাঁড়ি (।)-তে স্বাভাবিক বিরতি পড়ে।
// =====================================================================

/** ইমোজি ও চিহ্ন বাদ দেয়, যাতে TTS সেগুলো উচ্চারণ না করে; স্পেস ঠিক করে। */
export const cleanForSpeech = (text: string): string =>
  text
    // Astral-plane chars (all emoji/pictographs) via UTF-16 surrogate pairs
    .replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, "")
    // BMP symbol ranges: arrows, dingbats, variation selectors
    .replace(/[\u2600-\u27BF\u2190-\u21FF\u2B00-\u2BFF\uFE00-\uFE0F]/g, "")
    .replace(/[→←↑↓]/g, "")
    .replace(/^[\s,.;:!?।]+/g, "")
    .replace(/\s+/g, " ")
    .trim();

/**
 * বাংলা লেখাকে বাক্য-আকারে ভাগ করে — দাঁড়ি (।), পূর্ণচ্ছেদ, প্রশ্ন/বিস্ময়
 * চিহ্নে, আর তাও লম্বা হলে কমায়। প্রতিটি টুকরোর ভেতরের স্পেস সংকুচিত।
 */
export const chunkForTTS = (text: string, maxLen = 180): string[] => {
  if (!text) return [];
  const normalized = text.replace(/\s+/g, " ").trim();
  if (normalized.length <= maxLen) return [normalized];

  const out: string[] = [];
  let buf = "";
  const flush = () => {
    if (buf.trim()) out.push(buf.trim());
    buf = "";
  };

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    buf += ch;
    const isSentenceEnd =
      ch === "।" || ch === "." || ch === "?" || ch === "!" || ch === "\n";
      const isClauseEnd = ch === "," || ch === ";" || ch === ":" || ch === "—";
    if (buf.length >= maxLen && (isSentenceEnd || isClauseEnd)) {
      flush();
    } else if (buf.length >= maxLen && i === normalized.length - 1) {
      flush();
    } else if (isSentenceEnd) {
      flush();
    }
  }
  if (buf.trim()) out.push(buf.trim());
  return out;
};
