# Data Model

The executable contract is the Zod schema in `src/schemas/story/v1/` plus the rules in `src/domain/story/`. Valid example documents for every shape are in `tests/unit/story/fixtures/stories.ts`; invalid variants are built from them in `tests/unit/story/rules.test.ts`.

## Story version document (schema v1)

A story version is one JSON document:

- `schemaVersion`: `1`.
- `shape`: `linear` | `shape1` | `shape2` | `shape3`.
- `language`: `en` | `he`.
- `title`: short story title.
- `segments`: a map from slot key to `{ text }`.
- `prompts`: a map from prompt key to `{ text, options: [option, option] }`, where each option has `{ label, icon }` and `icon` is a key from the built-in icon set.

### Slots and prompts per shape

| Shape    | Story segments (slot keys)                                                        | Prompts                    | Paths |
| -------- | --------------------------------------------------------------------------------- | -------------------------- | ----- |
| `linear` | `part1`, `part2`, `part3`                                                         | none                       | 1     |
| `shape1` | `opening`, `ending1`, `ending2`                                                   | `choice`                   | 2     |
| `shape2` | `opening`, `pickA1`, `pickA2`, `middle`, `ending1`, `ending2`                     | `pickA`, `choice`          | 4     |
| `shape3` | `opening`, `pickA1`, `pickA2`, `pickB1`, `pickB2`, `middle`, `ending1`, `ending2` | `pickA`, `pickB`, `choice` | 8     |

Playback order: upfront pick prompts first (before any narration of the story), then `opening`, the chosen pick-bound scenes, `middle`, the `choice` prompt, and the chosen ending. Linear plays `part1`–`part3`.

### Rules checked on every version (plan R7–R11)

- Exactly the shape's slots and prompts, no more and no fewer.
- Every prompt has exactly 2 options, each with a known icon key.
- Every path, counting its segments and prompts, fits the 3–6 minute target at the language's narration pace (English 110, Hebrew 90 words per minute). This is checked per path rather than per slot, because the requirement is about path length (plan R10, KTD12).
- Shared segments (`opening`, `middle`, endings) mention no pick option label; a pick-bound scene mentions only its own pick's label.

## Entities

| Entity                   | Purpose                                                                                                 |
| ------------------------ | ------------------------------------------------------------------------------------------------------- |
| Parent                   | Supabase Auth user plus profile: operator flag, consent timestamp                                       |
| Consent                  | Which provider list the parent accepted, and when                                                       |
| Family tag               | Optional pilot tags (existing device user; language cohort)                                             |
| Child profile            | Nickname, age band (3–6), preferences                                                                   |
| Story                    | Belongs to a child profile, or to the operator as a baseline story; points at its published version     |
| Library entry            | Links a baseline story into a child's library without copying it                                        |
| Story version            | The JSON document, state, inputs snapshot, manifest after publish                                       |
| Narration asset          | One audio file per slot and prompt of a version: source (generated or uploaded), storage path, duration |
| Job                      | `generate_version` or `narrate_clip`, with attempts, next run time and last error                       |
| Pilot event              | Append-only behavioral events without story text                                                        |
| Benchmark run and rating | Narration benchmark sessions and ratings                                                                |

## Story version states

`generating` → `in_review` | `failed`; `in_review` → `approved` | `discarded` | `generating` (regenerate); `approved` → `narrating` → `published` | `narration_failed`; `published` → `removed`. An edit to an approved or published version creates a new version in `in_review`; the published version stays live until its replacement is published.

## Audio storage

Private bucket, path `stories/{storyId}/versions/{versionId}/{slotKey}.mp3`. Paths never change after publish. The published manifest lists slots in play order with audio paths and durations.
