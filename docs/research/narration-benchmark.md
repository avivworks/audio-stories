# Narration Benchmark

Decides which TTS provider and voice narrate each language (plan R21, R40). Run it with children aged
about 3–6 **before** recruiting the main pilot families.

## How to run it

1. Get API access for ElevenLabs and Google Cloud Text-to-Speech, and set `ELEVENLABS_API_KEY` and
   `GOOGLE_APPLICATION_CREDENTIALS` in `.env.local`.
2. List candidate voices per language in `evaluation/benchmark/candidates.json` as
   `provider:voiceId[:model]`. English needs at least two providers (workplan section 13). ElevenLabs
   Hebrew needs a Hebrew-capable model such as `eleven_v4` or `eleven_v3`.
3. Run `npm run benchmark:generate` (costs TTS credits). It renders every passage in
   `evaluation/benchmark/scripts/` with every candidate voice.
4. In the app, open Operator → Narration benchmark → Start a listening session, one session per child.
   Clips are numbered and shuffled per session; provider names are hidden.
5. Rate every clip on the five criteria and add notes.
6. Download the results CSV and record the decision below.

## Criteria

| Criterion                              | Scale             |
| -------------------------------------- | ----------------- |
| Naturalness                            | 1–5               |
| Pronunciation                          | 1–5               |
| Did the child follow it comfortably?   | yes / partly / no |
| Pleasant enough for repeated listening | 1–5               |
| Handling of names and dialogue         | 1–5               |

## Decision

_To be filled in after the sessions._

| Language | Provider | Voice | Model | Why | Setting               |
| -------- | -------- | ----- | ----- | --- | --------------------- |
| English  |          |       |       |     | `NARRATION_VOICE_EN=` |
| Hebrew   |          |       |       |     | `NARRATION_VOICE_HE=` |

If no Hebrew voice clears the bar for credible child tests, use uploaded recordings for a small Hebrew
set of Linear and Shape 1–2 stories (plan R20).
