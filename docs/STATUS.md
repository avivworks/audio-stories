# Project Status

**Last updated:** 2026-12-21
**Current phase:** Week 4, stabilization and pilot readiness (built; not yet run on real providers)
**Current plan:** [MVP Run-Readiness Plan](plans/2026-09-29-001-mvp-run-readiness-plan.md)
**Source of truth:** the MVP plan (`docs/plans/2026-09-28-1318-feat-audio-story-mvp-plan.md`) and `docs/DECISIONS.md`

## Current state

The MVP is built, reviewed and merged to `main`. It has been tested only with fixture providers (canned stories, silent audio); nothing has run against a real LLM or TTS provider yet.

## Completed

- **D1–D3 (product, domain and architecture contracts):** the MVP plan's Product Contract, `PRD.md`, `MVP_SCOPE.md`, `DATA_MODEL.md`, `ARCHITECTURE.md`, `DECISIONS.md`.
- **D5 (technical skeleton):** Next.js + Supabase, CI checks, migrations.
- **D7–D12:** LLM port with an Anthropic adapter, structured generation with rule checks and a separate safety review, parent create/review/edit/regenerate/approve flow, story lifecycle, TTS adapters (ElevenLabs, Google), audio storage and publishing.
- **D14–D16:** child mode (full-screen browser mode with picture cards, narrated picks and choices, parent gate), bounded branching shapes.
- **D19–D21:** multi-reviewer code review with all findings fixed; failure handling for malformed output, provider outage, TTS failure and invalid state.
- Pilot tools: baseline stories, family tags, metrics and CSV export, narration benchmark sessions, story-generation evaluation set.
- **Public release prep (2026-12-21):** README for outside readers with screenshots; Next.js and Zod upgraded past published security advisories (no production advisories left).
- **LLM provider research:** two independent reports and a synthesis (`docs/research/llm-selection/`); decision T-17.

## In progress

Phase 0 of the run-readiness plan: model configuration, time safety, per-call logging, live smoke tests, the OpenAI adapter (T-18), and the bake-off harness.

## Not yet done

- **Week 2 exit gate:** a parent creating, approving and playing a _real_ generated story. This needs API keys.
- **D6/D13/D22:** the narration benchmark with children and the voice choice per language.
- **D18/D23:** the evaluation and bake-off run against real models.
- **D17:** the independent QA pass (a separate QA agent, D-15).
- **D24/D25:** deployment and the pilot build.
- Legal and privacy review of provider terms and child data handling.

## Next recommended step

Finish Phase 0. Then, with an Anthropic API key, run the first live story end to end (plan Phase 1).
