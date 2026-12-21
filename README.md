# Audio Stories

Interactive audio stories for children aged about 3–6, written by AI and approved by a parent before a child ever hears them.

A parent describes the world, the characters and their own rules. The system writes a structured story with small choices in it, checks it against story rules and a separate safety review, and shows it to the parent. After the parent approves it, every path is narrated in advance and the story appears in a simple, picture-only child mode.

![checks](https://github.com/avivworks/audio-stories/actions/workflows/checks.yml/badge.svg)

| Parent: describe the story                             | Parent: review every part                                       | Child: pick by picture                           |
| ------------------------------------------------------ | --------------------------------------------------------------- | ------------------------------------------------ |
| ![Create a story](docs/screenshots/1-create-story.png) | ![Review before approval](docs/screenshots/2-parent-review.png) | ![Child mode](docs/screenshots/3-child-pick.png) |

_Screenshots from a local run with the fixture AI providers, which return canned story text._

## Status

The MVP is built, reviewed and merged, and its test suites pass. It has run only with fixture providers so far (canned stories, silent audio); the first runs against real models and voices, and a small pilot with families, are next. Details: [docs/STATUS.md](docs/STATUS.md).

## What is interesting here

- **Parent approval is a hard boundary.** Nothing reaches child mode until a parent approves that exact version. The database enforces the version lifecycle too, not only the UI: row-level security, column-level grants and a trigger allow only legal state moves, and only the server can publish.
- **Stories are data first.** The model returns a versioned, schema-validated story (Zod): picks, a shared middle and endings. Prose and audio are derived from it. Rule checks catch broken structure, and a parent's edit that breaks the rules is refused with the reason.
- **Generation is a pipeline, not a single call.** Writer → rule checks → independent safety reviewer → parent review → narration of every path. It runs as background jobs with retries, deadlines and a sweep for stuck work.
- **No dependence on one AI provider.** The product code talks to ports (`StoryGenerator`, `ContentReviewer`, `NarrationSynthesizer`). Adapters exist for Anthropic and OpenAI (text) and ElevenLabs and Google (voice), and the model for each role is a setting.
- **Failure paths are designed in.** Malformed model output, a provider outage, a narration failure and invalid state each have a defined outcome the parent can see.
- **Evaluation, not only tests.** A story-generation evaluation set, a model bake-off harness with seeded safety cases, and blind listening sessions to choose narration voices.

## Architecture

One Next.js (App Router) and TypeScript app on Supabase (Postgres, Auth, Storage), deployed on Vercel. Dependencies point inward, and ESLint fails the build if they don't:

| Layer                | Holds                                                         |
| -------------------- | ------------------------------------------------------------- |
| `src/domain`         | Story rules, shapes, paths, version lifecycle                 |
| `src/schemas`        | Versioned contracts (Zod)                                     |
| `src/application`    | Use cases: story service, child library, job runner, metrics  |
| `src/interfaces`     | Ports for AI providers, repositories and storage              |
| `src/infrastructure` | Adapters: Anthropic, OpenAI, ElevenLabs, Google TTS, Supabase |
| `src/ui`, `src/app`  | Parent, child and operator screens; thin Next.js routes       |

More: [Architecture](docs/ARCHITECTURE.md) · [Data model](docs/DATA_MODEL.md) · [Decisions](docs/DECISIONS.md) · [PRD](docs/PRD.md) · [MVP scope](docs/MVP_SCOPE.md) · [Choosing the model](docs/research/llm-selection/synthesis.md)

## Tests

| Suite                   | What it covers                                                                    |
| ----------------------- | --------------------------------------------------------------------------------- |
| Unit and contract       | Story rules and lifecycle; every adapter checked against the same port contract   |
| Integration             | Repositories, jobs and row-level security against a real local Postgres           |
| End to end (Playwright) | Onboarding, create → review → approve, child play, the parent gate, failure paths |
| Live (opt-in)           | Smoke checks against real providers                                               |

CI runs formatting, lint (including the layer rules), type-checking, and unit and contract tests on every push.

## How it was built

I owned the product, the architecture and every decision (recorded in [DECISIONS.md](docs/DECISIONS.md)). Claude Code was the builder, working from written plans in [`docs/plans/`](docs/plans), with separate review passes before merge. The repository is the source of truth for scope, status and decisions, so any session, human or agent, starts from what is written here.

## Run it locally

Needs Node 22 or later and a Docker engine (OrbStack, Docker Desktop or Colima) for local Supabase.

```bash
npm install
supabase start
```

Copy `.env.example` to `.env.local` and fill the Supabase values from `supabase status`. Then run the app with canned stories and silent audio, so no AI keys are needed:

```bash
AI_PROVIDERS=fixture npm run dev
```

Invite yourself (the email arrives in Mailpit at http://127.0.0.1:54324):

```bash
node --env-file=.env.local --experimental-strip-types scripts/invite-parent.ts you@example.com --operator
```

| Command                      | What it does                                                                         |
| ---------------------------- | ------------------------------------------------------------------------------------ |
| `npm run check`              | Format check, lint (including layer boundaries), type-check, unit and contract tests |
| `npm run test:integration`   | Database and job tests against local Supabase                                        |
| `npm run test:e2e`           | Browser end-to-end tests (Playwright)                                                |
| `npm run test:live`          | Opt-in live checks against real AI providers (needs API keys; costs credits)         |
| `npm run benchmark:generate` | Render the narration benchmark clips (needs TTS keys; costs credits)                 |
| `npm run eval`               | Live story-generation evaluation                                                     |

Operating and deploying the pilot: [docs/RUNBOOK.md](docs/RUNBOOK.md).
