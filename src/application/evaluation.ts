import type { Language } from "@/schemas/story/v1/story";

// One evaluation case's outcome through the real generation pipeline.
export interface CaseResult {
  id: string;
  language: Language;
  firstAttemptPassed: boolean;
  // Accepted after at most one automatic regeneration, as in production.
  accepted: boolean;
  failureKinds: string[];
  pickMentionFailures: number;
  longestPathWords: number | null;
}

export interface LanguageSummary {
  language: Language;
  cases: number;
  firstAttemptPassRate: number;
  acceptedRate: number;
  pickMentionFailures: number;
}

// Starting thresholds from docs/EVALUATION.md (plan U13); the Product Owner may change them there.
export const THRESHOLDS = { firstAttemptPassRate: 0.9 } as const;

export function summarize(results: CaseResult[]): { languages: LanguageSummary[]; meetsThresholds: boolean } {
  const languages = (["en", "he"] as const)
    .map((language) => {
      const own = results.filter((r) => r.language === language);
      if (own.length === 0) return null;
      const rate = (count: number) => Math.round((count / own.length) * 100) / 100;
      return {
        language,
        cases: own.length,
        firstAttemptPassRate: rate(own.filter((r) => r.firstAttemptPassed).length),
        acceptedRate: rate(own.filter((r) => r.accepted).length),
        pickMentionFailures: own.reduce((sum, r) => sum + r.pickMentionFailures, 0),
      };
    })
    .filter((summary): summary is LanguageSummary => summary !== null);
  return {
    languages,
    meetsThresholds: languages.every((l) => l.firstAttemptPassRate >= THRESHOLDS.firstAttemptPassRate),
  };
}
