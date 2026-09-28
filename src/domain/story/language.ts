// Language-specific behavior the domain needs, supplied from the content/provider layer (plan R27).
export interface LanguageProfile {
  // Slow narration pace for young children, used to turn the 3–6 minute target into word budgets.
  wordsPerMinute: number;
  countWords(text: string): number;
  // Whether the text mentions an option label as a word or phrase (not inside another word).
  mentions(text: string, label: string): boolean;
}

// Target path length (plan R10).
export const PATH_MINUTES = { min: 3, max: 6 } as const;
