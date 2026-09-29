import { describe, expect, it } from "vitest";
import { summarize, type CaseResult } from "@/application/evaluation";

const result = (
  id: string,
  language: "en" | "he",
  firstAttemptPassed: boolean,
  extra: Partial<CaseResult> = {},
): CaseResult => ({
  id,
  language,
  firstAttemptPassed,
  accepted: true,
  failureKinds: [],
  pickMentionFailures: 0,
  longestPathWords: 400,
  ...extra,
});

describe("evaluation scoring", () => {
  it("reports English and Hebrew separately", () => {
    const { languages } = summarize([
      result("a", "en", true),
      result("b", "he", false),
      result("c", "he", true),
    ]);
    expect(languages).toEqual([
      { language: "en", cases: 1, firstAttemptPassRate: 1, acceptedRate: 1, pickMentionFailures: 0 },
      { language: "he", cases: 2, firstAttemptPassRate: 0.5, acceptedRate: 1, pickMentionFailures: 0 },
    ]);
  });

  it("counts pick mentions in shared scenes as pick-neutrality failures", () => {
    const { languages } = summarize([result("a", "en", false, { pickMentionFailures: 2 })]);
    expect(languages[0]?.pickMentionFailures).toBe(2);
  });

  it("fails the thresholds when a language's first-attempt pass rate is under 90%", () => {
    const passing = Array.from({ length: 10 }, (_, i) => result(`en${i}`, "en", true));
    expect(summarize(passing).meetsThresholds).toBe(true);
    expect(
      summarize([...passing.slice(0, 8), result("x", "en", false), result("y", "en", false)]).meetsThresholds,
    ).toBe(false);
  });
});
