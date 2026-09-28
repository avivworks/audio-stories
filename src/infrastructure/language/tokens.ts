// Letter-run tokenizer shared by the language profiles; strips Hebrew niqqud and cantillation marks.
export const tokenize = (text: string): string[] =>
  text
    .normalize("NFC")
    .replace(/[֑-ׇ]/g, "")
    .toLowerCase()
    .match(/[\p{L}\p{N}]+/gu) ?? [];

// True when `phrase` appears in `tokens` as consecutive tokens; `matchFirst` decides the first-token match.
export function containsPhrase(
  tokens: string[],
  phrase: string[],
  matchFirst: (token: string, first: string) => boolean,
): boolean {
  if (phrase.length === 0) return false;
  for (let i = 0; i + phrase.length <= tokens.length; i++) {
    if (!matchFirst(tokens[i]!, phrase[0]!)) continue;
    if (phrase.slice(1).every((word, j) => tokens[i + 1 + j] === word)) return true;
  }
  return false;
}
