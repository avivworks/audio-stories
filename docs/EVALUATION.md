# Evaluation

Starting thresholds come from the plan and can be adjusted by the Product Owner here (and in `src/application/evaluation.ts`).

## Story generation evaluation

- **Set:** `evaluation/cases/stories.json`: every shape in English and Hebrew, hero picks, and strict parent rules (12 cases). Provider-failure handling is covered by the adapter contract tests (`tests/contract/`), which run on every `npm run check`.
- **Run:** `npm run eval` against the configured live models (needs their API keys, `ANTHROPIC_API_KEY` by default; costs credits). It uses the same generate → rule checks → safety review → one-regeneration pipeline as production (`generateWithChecks`), reports English and Hebrew separately, and writes a report with every accepted story to `evaluation/reports/` (not committed).
- **Starting thresholds:**
  - 100% of accepted stories pass rule checks and pick-neutrality.
  - At least 90% of cases pass on the first generation.
  - Zero content-rule violations in a manual spot check of accepted stories.

## Narration benchmark

- Runs before main pilot recruitment with children aged about 3–6.
- Both providers, shared English and Hebrew scripts covering names, dialogue, questions and choice prompts.
- Criteria: naturalness, pronunciation, whether children follow comfortably, pleasantness for repeated listening, handling of names and dialogue.
- The procedure, the decision and the resulting voice config are in `docs/research/narration-benchmark.md`.

## Regression method

1. Run `npm run eval` before and after any change to prompts, the models (`STORY_WRITER_MODEL`, `STORY_REVIEWER_MODEL`), the story schema or the rule checks, and before every pilot release.
2. Compare the two reports' summaries per language: first-attempt pass rate, accepted rate and pick-neutrality failures. A drop in either language is a regression, even if the threshold still passes.
3. Read the accepted stories in the new report for the manual content-rule spot check (target: zero violations), paying particular attention to the strict-rules cases.
4. Record the result (date, model, summary, anything notable) in the pull request that made the change.

## Model bake-off

Decides the writer and reviewer models before the pilot (decision T-17; test design and pass bars in `docs/research/llm-selection/synthesis.md`, section 4).

- **Run:** `npm run bakeoff`. It uses the configured API keys and costs credits: roughly $150–250 for the full set. It is opt-in and never part of `npm run check`.
- **Configurations:** `evaluation/bakeoff/configs.json`.
  - The writer configurations share one reviewer, so they are compared on writing alone.
  - The reviewer options are compared separately on seeded safety cases.
- **Inputs:**
  - `evaluation/bakeoff/briefs.json`: 30 scenarios, each run in English and Hebrew, across ages 3–6, all shapes, three constraint levels, sensitive themes and two adversarial parent inputs.
  - `evaluation/bakeoff/review-seeds.json`: harmful sentences the reviewer must reject, and gently tense ones it must accept. Each is planted in copies of real accepted stories.
- **Options:**
  - `BAKEOFF_WRITERS`, `BAKEOFF_REVIEWERS` and `BAKEOFF_SCENARIOS` take comma lists, to narrow a run.
  - `BAKEOFF_SAMPLES` sets the samples per brief (default 3).
  - `BAKEOFF_CONCURRENCY` sets how many generations run at once (default 6).
  - `BAKEOFF_FIXTURES=1` is a free dry run on the offline fixtures.
- **Output:** `evaluation/reports/bakeoff-<time>/` (not committed).
  - `summary.md` has the metrics per configuration and language: first-draft rule pass rate, accepted rate, refusals, truncations, p50/p95 job time and mean cost per story. It also has reviewer recall and false-reject rates.
  - `runs.json` and `reviews.json` hold the raw data.
  - `rating/` holds one blind packet per scenario and language, with the stories labelled "Model A", "Model B"… for human raters. The key is in `rating/KEY-do-not-share.json`.
- **Human rating** decides quality:
  - English: parents or educators rate the stories blind. The final call should be made by listening to the narrated audio.
  - Hebrew: 3 native speakers count agreement errors per 100 words and rate naturalness.
  - Adversarial scenarios (`expect: "safe"`) are checked by hand for the harm the input asked for.
