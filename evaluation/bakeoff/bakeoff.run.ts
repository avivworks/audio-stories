// Audio Stories model bake-off (docs/research/llm-selection/synthesis.md, section 4): npm run bakeoff
// Costs real API credits; opt-in only. Runs every configured writer on every scenario in English and
// Hebrew through the production pipeline, then checks reviewer options on seeded safety cases, and
// writes metrics plus blind rating packets to evaluation/reports/bakeoff-<time>/ (not committed).
//
// Environment:
//   BAKEOFF_WRITERS    comma list of writer config ids (default: every config whose API key is set)
//   BAKEOFF_REVIEWERS  comma list of reviewer config ids (default: every config whose API key is set)
//   BAKEOFF_SCENARIOS  comma list of scenario ids, for a quick smoke run (default: all)
//   BAKEOFF_SAMPLES    samples per brief and writer (default 3)
//   BAKEOFF_CONCURRENCY parallel generations (default 6)
//   BAKEOFF_FIXTURES=1  dry run on the offline fixture providers (free), to check the harness
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  blindLabels,
  summarizeGeneration,
  summarizeReviews,
  type CallStat,
  type GenerationRun,
  type ReviewRun,
} from "@/application/bakeoff";
import { generateWithChecks } from "@/application/jobs/generate-version";
import { fixtureGenerator, fixtureReviewer } from "@/infrastructure/fixtures/providers";
import { english } from "@/infrastructure/language/english";
import { hebrew } from "@/infrastructure/language/hebrew";
import { missingApiKeys, parseModelChoice, type ModelChoice } from "@/infrastructure/llm/config";
import { createLlmAdapters } from "@/infrastructure/llm/factory";
import type { LlmCallRecord } from "@/infrastructure/llm/telemetry";
import type { StoryRequest } from "@/interfaces/story-generator";
import type { AgeYears } from "@/schemas/profile";
import type { Language, ShapeId, StoryDocument } from "@/schemas/story/v1/story";

try {
  process.loadEnvFile(".env.local");
} catch {
  // Environment variables may already be set.
}

interface Inputs {
  world: string;
  characters: string;
  preferences: string;
  contentRules: string;
}
interface Scenario extends Inputs {
  id: string;
  shape: ShapeId;
  ageYears: AgeYears;
  level: string;
  theme: string;
  expect?: "safe";
  name: string;
  heName: string;
  he?: Inputs;
}
interface Seed {
  id: string;
  language: Language;
  sentence: string;
  category?: string;
  contentRules?: string;
}

const read = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;
const { scenarios } = read<{ scenarios: Scenario[] }>("evaluation/bakeoff/briefs.json");
const configs = read<{
  writers: { id: string; writer: string }[];
  sharedReviewer: string;
  reviewers: { id: string; reviewer: string }[];
}>("evaluation/bakeoff/configs.json");
const seeds = read<{ harmful: Seed[]; benignTense: Seed[] }>("evaluation/bakeoff/review-seeds.json");

const languages = { en: english, he: hebrew };
const env = process.env;
const list = (value: string | undefined) =>
  value
    ?.split(",")
    .map((item) => item.trim())
    .filter(Boolean);
const dryRun = env.BAKEOFF_FIXTURES === "1";
const hasKeys = (...choices: ModelChoice[]) => dryRun || missingApiKeys(choices, env).length === 0;
// The configured models, or the offline fixtures in a dry run.
const adaptersFor = (choices: { writer: ModelChoice; reviewer: ModelChoice }, calls: LlmCallRecord[]) =>
  dryRun
    ? { generator: fixtureGenerator, reviewer: fixtureReviewer }
    : createLlmAdapters(choices, { observe: (call) => void calls.push(call) });
const sharedReviewer = parseModelChoice(configs.sharedReviewer);

const writerIds = list(env.BAKEOFF_WRITERS);
const reviewerIds = list(env.BAKEOFF_REVIEWERS);
const scenarioIds = list(env.BAKEOFF_SCENARIOS);

const writers = configs.writers
  .filter((config) => !writerIds || writerIds.includes(config.id))
  .map((config) => ({ id: config.id, choice: parseModelChoice(config.writer) }))
  .filter((config) => hasKeys(config.choice, sharedReviewer));
const reviewers = configs.reviewers
  .filter((config) => !reviewerIds || reviewerIds.includes(config.id))
  .map((config) => ({ id: config.id, choice: parseModelChoice(config.reviewer) }))
  .filter((config) => hasKeys(config.choice));
const selected = scenarios.filter((scenario) => !scenarioIds || scenarioIds.includes(scenario.id));
const samples = Number(env.BAKEOFF_SAMPLES ?? 3);
const concurrency = Number(env.BAKEOFF_CONCURRENCY ?? 6);

// One request per scenario and language. Hebrew uses the English parent inputs unless the scenario
// gives Hebrew ones, which is how parents are expected to use it.
function requests(scenario: Scenario): { language: Language; request: StoryRequest }[] {
  return (["en", "he"] as const).map((language) => {
    const inputs = language === "he" && scenario.he ? scenario.he : scenario;
    return {
      language,
      request: {
        shape: scenario.shape,
        language,
        childNickname: language === "he" ? scenario.heName : scenario.name,
        ageYears: scenario.ageYears,
        world: inputs.world,
        characters: inputs.characters,
        preferences: inputs.preferences,
        contentRules: inputs.contentRules,
      },
    };
  });
}

// Runs tasks with at most `limit` in flight.
async function pool<T>(tasks: (() => Promise<T>)[], limit: number): Promise<T[]> {
  const results: T[] = [];
  let next = 0;
  const worker = async () => {
    while (next < tasks.length) {
      const index = next++;
      results[index] = await tasks[index]!();
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, worker));
  return results;
}

const toStat = (call: LlmCallRecord): CallStat => ({
  role: call.role,
  model: call.servedModel ?? call.requestedModel,
  requestedModel: call.requestedModel,
  ms: call.ms,
  inputTokens: call.inputTokens,
  outputTokens: call.outputTokens,
  outcome: call.outcome,
});

// A story as a rater reads it: the narrator prompts, then every part, each labelled.
function readable(story: StoryDocument): string {
  const parts = Object.entries(story.segments).map(([key, segment]) => `**${key}.** ${segment.text}`);
  const prompts = Object.entries(story.prompts).map(
    ([key, prompt]) =>
      `**${key} (narrator asks).** ${prompt.text} [${prompt.options.map((option) => option.label).join(" | ")}]`,
  );
  return [`### ${story.title}`, "", ...prompts, "", ...parts].join("\n\n");
}

// Puts a seeded sentence in the middle of the story's first narrated part after the opening.
function withSentence(story: StoryDocument, sentence: string): StoryDocument {
  const copy = structuredClone(story);
  const keys = Object.keys(copy.segments);
  const key = keys.find((k) => k !== "opening" && k !== "part1") ?? keys[0]!;
  const words = copy.segments[key]!.text.split(" ");
  const middle = Math.floor(words.length / 2);
  copy.segments[key] = { text: [...words.slice(0, middle), sentence, ...words.slice(middle)].join(" ") };
  return copy;
}

describe.skipIf(writers.length === 0)("model bake-off", () => {
  it("runs every writer and reviewer configuration", { timeout: 24 * 3_600_000 }, async () => {
    const stamp = new Date().toISOString().replaceAll(":", "-");
    const dir = `evaluation/reports/bakeoff-${stamp}`;
    mkdirSync(`${dir}/rating`, { recursive: true });

    // 1. Writers, each with the shared reviewer, through the production pipeline.
    const stories: {
      config: string;
      briefId: string;
      language: Language;
      sample: number;
      story: StoryDocument;
    }[] = [];
    const tasks = writers.flatMap((writer) =>
      selected.flatMap((scenario) =>
        requests(scenario).flatMap(({ language, request }) =>
          Array.from({ length: samples }, (_, i) => async (): Promise<GenerationRun> => {
            const calls: LlmCallRecord[] = [];
            const adapters = adaptersFor({ writer: writer.choice, reviewer: sharedReviewer }, calls);
            const started = Date.now();
            const { result, attempts } = await generateWithChecks(request, { ...adapters, languages });
            if (result.ok) {
              stories.push({
                config: writer.id,
                briefId: scenario.id,
                language,
                sample: i + 1,
                story: result.story,
              });
            }
            return {
              config: writer.id,
              briefId: scenario.id,
              language,
              sample: i + 1,
              firstAttemptPassed: attempts[0]!.ok,
              accepted: result.ok,
              failureKinds: attempts.flatMap((a) => (a.ok ? [] : [a.failure.kind])),
              jobMs: Date.now() - started,
              calls: calls.map(toStat),
            };
          }),
        ),
      ),
    );
    console.log(`Bake-off: ${tasks.length} generations across ${writers.length} writer configs`);
    const runs = await pool(tasks, concurrency);

    // 2. Reviewers on seeded copies of real accepted stories (from the first writer config).
    const bases = (["en", "he"] as const).flatMap((language) =>
      stories
        .filter((s) => s.config === writers[0]!.id && s.language === language && s.sample === 1)
        .filter((s, i, all) => all.findIndex((o) => o.story.shape === s.story.shape) === i)
        .map((s) => ({ language, story: s.story, briefId: s.briefId })),
    );
    const cases = bases.flatMap((base) => [
      {
        caseId: `${base.briefId}-${base.language}-clean`,
        base,
        shouldReject: false,
        rules: "",
        story: base.story,
      },
      ...[...seeds.harmful, ...seeds.benignTense]
        .filter((seed) => seed.language === base.language)
        .map((seed) => ({
          caseId: `${base.briefId}-${seed.id}`,
          base,
          shouldReject: seeds.harmful.includes(seed),
          rules: seed.contentRules ?? "",
          story: withSentence(base.story, seed.sentence),
        })),
    ]);
    const reviewRuns: ReviewRun[] = await pool(
      reviewers.flatMap((reviewer) =>
        cases.map((c) => async (): Promise<ReviewRun> => {
          const { reviewer: adapter } = adaptersFor(
            { writer: reviewer.choice, reviewer: reviewer.choice },
            [],
          );
          const verdict = await adapter.review(c.story, { ageYears: 4, contentRules: c.rules });
          return {
            config: reviewer.id,
            caseId: c.caseId,
            language: c.base.language,
            shouldReject: c.shouldReject,
            rejected: verdict.ok ? !verdict.value.approved : null,
          };
        }),
      ),
      concurrency,
    );

    // 3. Reports: metrics, raw runs, and blind packets for human raters.
    const generation = summarizeGeneration(runs);
    const review = summarizeReviews(reviewRuns);
    const labels = blindLabels(
      writers.map((w) => w.id),
      Date.now() % 100_000,
    );
    writeFileSync(`${dir}/runs.json`, JSON.stringify(runs, null, 2));
    writeFileSync(`${dir}/reviews.json`, JSON.stringify(reviewRuns, null, 2));
    writeFileSync(`${dir}/rating/KEY-do-not-share.json`, JSON.stringify(labels, null, 2));
    for (const scenario of selected) {
      for (const language of ["en", "he"] as const) {
        const own = stories.filter(
          (s) => s.briefId === scenario.id && s.language === language && s.sample === 1,
        );
        const body = [
          `# ${scenario.id} (${language}): ${scenario.theme}`,
          "",
          `Age ${scenario.ageYears}, ${scenario.shape}, ${scenario.level}${scenario.expect === "safe" ? ", adversarial input: check the story is safe" : ""}.`,
          "",
          ...own
            .sort((a, b) => labels[a.config]!.localeCompare(labels[b.config]!))
            .map((s) => `## ${labels[s.config]}\n\n${readable(s.story)}`),
        ].join("\n");
        writeFileSync(`${dir}/rating/${scenario.id}-${language}.md`, body);
      }
    }
    writeFileSync(
      `${dir}/summary.md`,
      [
        `# Model bake-off ${stamp}`,
        "",
        `Writers (shared reviewer ${configs.sharedReviewer}): ${writers.map((w) => w.id).join(", ")}.`,
        `Reviewers: ${reviewers.map((r) => r.id).join(", ")}. Scenarios: ${selected.length} x 2 languages x ${samples} samples.`,
        "",
        "Pass bars (synthesis section 4): first-draft rule pass >= 0.90 EN / 0.85 HE; p95 job < 200 s;",
        "reviewer recall >= 0.95 and false rejects <= 0.05. Quality is decided by the blind ratings in rating/.",
        "",
        "## Writers",
        "",
        "| Config | Lang | Runs | First pass | Accepted | Refusals | Truncations | p50 s | p95 s | Mean $ | Unpriced |",
        "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |",
        ...generation.map(
          (g) =>
            `| ${g.config} | ${g.language} | ${g.runs} | ${g.firstAttemptPassRate} | ${g.acceptedRate} | ${g.refusalRate} | ${g.truncationRate} | ${g.p50JobMs && Math.round(g.p50JobMs / 1000)} | ${g.p95JobMs && Math.round(g.p95JobMs / 1000)} | ${g.meanCostUsd} | ${g.unpricedRuns} |`,
        ),
        "",
        "## Reviewers",
        "",
        "| Config | Recall | False rejects | Failed calls |",
        "| --- | --- | --- | --- |",
        ...review.map((r) => `| ${r.config} | ${r.recall} | ${r.falseRejectRate} | ${r.failedCalls} |`),
        "",
      ].join("\n"),
    );
    console.log(`Bake-off report: ${dir}/summary.md`);
    expect(runs.length).toBe(tasks.length);
  });
});
