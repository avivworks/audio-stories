import type { LanguageProfile } from "@/domain/story/language";
import { containsPhrase, tokenize } from "./tokens";

export const english: LanguageProfile = {
  wordsPerMinute: 110,
  countWords: (text) => tokenize(text).length,
  mentions: (text, label) =>
    containsPhrase(tokenize(text), tokenize(label), (token, first) => token === first),
};
