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
