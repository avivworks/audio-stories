# Audio Stories

A parent-controlled, AI-generated interactive audio story MVP for children aged about 3–6.

Start here:

- `docs/PRD.md` — the product.
- `docs/MVP_SCOPE.md` — what is in and out.
- `docs/ARCHITECTURE.md` and `docs/DECISIONS.md` — how it is built and why.
- `docs/DATA_MODEL.md` — the story schema and entities.
- `docs/plans/` — plans and task specs.

## Setup

Requires Node 22 or later. Local database tests also need Docker (for `supabase start`).

```bash
npm install
cp .env.example .env.local
npm run dev
```

## Commands

| Command                    | What it does                                                                         |
| -------------------------- | ------------------------------------------------------------------------------------ |
| `npm run check`            | Format check, lint (including layer boundaries), type-check, unit and contract tests |
| `npm run test:integration` | Database and job tests against local Supabase                                        |
| `npm run test:e2e`         | Browser end-to-end tests (Playwright)                                                |
| `npm run test:live`        | Opt-in live checks against real AI providers (needs API keys; costs credits)         |
| `npm run eval`             | Live story-generation evaluation                                                     |
