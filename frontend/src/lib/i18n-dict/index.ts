// =============================================================
//  Bangla → English translation registry
//  ------------------------------------------------------------
//  The whole UI was authored with Bangla copy hard-coded inside
//  the components, so switching the language toggle to English
//  used to leave most of the page in Bangla.
//
//  Rather than re-keying every string, we translate by value:
//  `tr("কোনো পোস্ট নেই।", lang)` → "No posts yet." when lang is
//  "en", and returns the original Bangla for "bn".
// =============================================================

import { PLACES } from "./places";
import { UI } from "./ui";
import { ADMIN } from "./admin";
import { PAGES } from "./pages";
import { ELIGIBILITY } from "./eligibility";
import { BLOG } from "./blog";
import { SERVICES_UI } from "./services";
import { CODEX, EN_COPY } from "./copy";

/**
 * Normalise a lookup key: collapse whitespace (JSX text nodes carry
 * indentation) and apply Unicode NFC, because some Bangla source
 * strings are stored decomposed while the dictionary is composed.
 */
function norm(s: string): string {
  return s.normalize("NFC").replace(/\s+/g, " ").trim();
}

const SOURCES = [
  UI,
  ADMIN,
  PAGES,
  ELIGIBILITY,
  BLOG,
  SERVICES_UI,
  PLACES,
  CODEX,
];

/** English → Bangla, for `tr("English copy")` call sites. */
const REVERSE = EN_COPY;

export const BN_EN: Record<string, string> = (() => {
  const out: Record<string, string> = {};
  for (const src of SOURCES) {
    for (const [bnText, enText] of Object.entries(src)) {
      const key = norm(bnText);
      // First dictionary wins so page-specific wording beats the
      // generic place/name transliterations.
      if (!(key in out)) out[key] = enText;
    }
  }
  return out;
})();

/** Look up an English phrase for a Bangla source string. */
export function toEnglish(bnText: string): string | undefined {
  return BN_EN[norm(bnText)];
}

/**
 * Reverse index (English → Bangla), built from the same copy registry.
 * `tr("Find a donor")` বানানোর পর ইংরেজি পেজে ইংরেজিটাই থাকে, বাংলা
 * পেজে বাংলায় ফিরে আসে। Lookup case-insensitive (বাক্য-মাঝের ছোট হাতের
 * লেখাও মিলবে), কিন্তু canonical রূপটাই রাখা হয়।
 */
const EN_BN: Record<string, string> = (() => {
  const out: Record<string, string> = {};
  for (const [enText, bnText] of Object.entries(REVERSE)) {
    out[norm(enText).toLowerCase()] = bnText;
  }
  return out;
})();

/** Look up the Bangla original for an English copy string. */
export function toBangla(enText: string): string | undefined {
  return EN_BN[norm(enText).toLowerCase()];
}
