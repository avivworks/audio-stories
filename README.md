# Audio Stories

A parent-controlled, AI-generated interactive audio story MVP for children aged about 3–6.

Start here:

- `docs/PRD.md` — the product.
- `docs/MVP_SCOPE.md` — what is in and out.
- `docs/ARCHITECTURE.md` and `docs/DECISIONS.md` — how it is built and why.
- `docs/DATA_MODEL.md` — the story schema and entities.
- `docs/plans/` — plans and task specs.

## Setup

Requires Node 22 or later and a Docker engine (OrbStack, Docker Desktop or Colima) for local Supabase.

```bash
npm install
supabase start
```

Copy `.env.example` to `.env.local` and fill the Supabase values from `supabase status`. Then run the app with canned stories and silent audio (no AI keys needed):

```bash
AI_PROVIDERS=fixture npm run dev
```

Invite yourself (emails arrive in Mailpit at http://127.0.0.1:54324):

```bash
node --env-file=.env.local --experimental-strip-types scripts/invite-parent.ts you@example.com --operator
```

Operating and deploying the pilot: `docs/RUNBOOK.md`.

## Commands

| Command                      | What it does                                                                         |
| ---------------------------- | ------------------------------------------------------------------------------------ |
| `npm run check`              | Format check, lint (including layer boundaries), type-check, unit and contract tests |
| `npm run test:integration`   | Database and job tests against local Supabase                                        |
| `npm run test:e2e`           | Browser end-to-end tests (Playwright)                                                |
| `npm run test:live`          | Opt-in live checks against real AI providers (needs API keys; costs credits)         |
| `npm run benchmark:generate` | Render the narration benchmark clips (needs TTS keys; costs credits)                 |
| `npm run eval`               | Live story-generation evaluation                                                     |
