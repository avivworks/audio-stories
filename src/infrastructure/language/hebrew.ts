import type { LanguageProfile } from "@/domain/story/language";
import { containsPhrase, tokenize } from "./tokens";

// Single-letter prefixes Hebrew attaches to words (and, the, in, like, to, from, that), e.g. "מהיער".
const PREFIX_LETTERS = new Set(["ו", "ה", "ב", "כ", "ל", "מ", "ש"]);

const matchesWithPrefix = (token: string, word: string) => {
  if (token === word) return true;
  if (!token.endsWith(word)) return false;
  const prefix = token.slice(0, token.length - word.length);
  return prefix.length <= 3 && [...prefix].every((letter) => PREFIX_LETTERS.has(letter));
};

export const hebrew: LanguageProfile = {
  // Hebrew words carry attached prefixes, so fewer words fill the same narration time.
  wordsPerMinute: 90,
  countWords: (text) => tokenize(text).length,
  mentions: (text, label) => containsPhrase(tokenize(text), tokenize(label), matchesWithPrefix),
};
