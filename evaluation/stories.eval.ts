// Story generation evaluation against live providers (plan U13): npm run eval
// Costs real API credits; skipped without the API keys of the configured models. Writes a report to evaluation/reports/.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { summarize, THRESHOLDS, type CaseResult } from "@/application/evaluation";
import { generateWithChecks } from "@/application/jobs/generate-version";
import { enumerateSelections, playSteps } from "@/domain/story/paths";
import { english } from "@/infrastructure/language/english";
import { hebrew } from "@/infrastructure/language/hebrew";
import { missingApiKeys, modelChoicesFromEnv, type ModelChoice } from "@/infrastructure/llm/config";
import { createLlmAdapters } from "@/infrastructure/llm/factory";
import type { StoryRequest } from "@/interfaces/story-generator";
import type { StoryDocument } from "@/schemas/story/v1/story";

try {
  process.loadEnvFile(".env.local");
} catch {
  // Environment variables may already be set.
}

const languages = { en: english, he: hebrew };
const cases = (
  JSON.parse(readFileSync("evaluation/cases/stories.json", "utf8")) as {
    cases: (StoryRequest & { id: string })[];
  }
).cases;

const longestPath = (story: StoryDocument) =>
  Math.max(
    ...enumerateSelections(story.shape).map((selection) =>
      playSteps(story.shape, selection).reduce(
        (words, step) =>
          words +
          languages[story.language].countWords(
            step.kind === "segment" ? story.segments[step.key]!.text : story.prompts[step.key]!.text,
          ),
        0,
      ),
    ),
  );

const models = modelChoicesFromEnv(process.env);
const modelLabel = (choice: ModelChoice) =>
  [choice.provider, choice.model, choice.effort].filter(Boolean).join(":");

describe.skipIf(missingApiKeys([models.writer, models.reviewer], process.env).length > 0)(
  "story generation evaluation",
  () => {
    it("meets the evaluation thresholds", { timeout: 3_600_000 }, async () => {
      const { generator, reviewer } = createLlmAdapters(models);
      const results: CaseResult[] = [];
      const accepted: { id: string; story: StoryDocument }[] = [];
      for (const { id, ...request } of cases) {
        const { result, attempts } = await generateWithChecks(request, { generator, reviewer, languages });
        const reasons = attempts.flatMap((a) => (a.ok ? [] : a.failure.reasons));
        results.push({
          id,
          language: request.language,
          firstAttemptPassed: attempts[0]!.ok,
          accepted: result.ok,
          failureKinds: attempts.flatMap((a) => (a.ok ? [] : [a.failure.kind])),
          pickMentionFailures: reasons.filter((r) => /mentions/.test(r)).length,
          longestPathWords: result.ok ? longestPath(result.story) : null,
        });
        if (result.ok) accepted.push({ id, story: result.story });
      }

      const summary = summarize(results);
      const stamp = new Date().toISOString().replaceAll(":", "-");
      mkdirSync("evaluation/reports", { recursive: true });
      writeFileSync(
        `evaluation/reports/${stamp}.md`,
        [
          `# Story evaluation ${stamp}`,
          "",
          `Models: writer ${modelLabel(models.writer)}, reviewer ${modelLabel(models.reviewer)}. Threshold: first-attempt pass rate ≥ ${THRESHOLDS.firstAttemptPassRate} per language.`,
          "",
          "## Summary",
          "",
          "```json",
          JSON.stringify(summary, null, 2),
          "```",
          "",
          "## Cases",
          "",
          "```json",
          JSON.stringify(results, null, 2),
          "```",
          "",
          "## Accepted stories (for the manual content-rule spot check)",
          "",
          ...accepted.flatMap(({ id, story }) => [
            `### ${id}`,
            "",
            "```json",
            JSON.stringify(story, null, 2),
            "```",
            "",
          ]),
        ].join("\n"),
      );
      console.log(JSON.stringify(summary, null, 2));

      // Accepted stories passed the rules and the review by construction; the rate is what can regress.
      expect(summary.meetsThresholds).toBe(true);
    });
  },
);
