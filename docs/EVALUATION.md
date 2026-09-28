# Evaluation

Filled in by U13 (evaluation suite) and U12 (narration benchmark). Starting thresholds come from the plan and can be adjusted by the Product Owner here.

## Story generation evaluation

- **Set:** every shape in English and Hebrew, hero and non-hero picks, strict content rules, and provider-failure fixtures (`evaluation/cases/`).
- **Run:** `npm run eval` against live providers; reports English and Hebrew separately.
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

To be defined by U13.
