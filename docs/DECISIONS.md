# Decisions

This file records approved product and operating decisions only.

Unresolved questions belong in task specs, research briefs, or status notes until explicitly decided.

There are two sets below. The foundation decisions (D-001 to D-014) were approved before planning began. The MVP plan decisions (D-01 to D-13 and T-01 to T-16) were made in the plan (`docs/plans/2026-09-28-1318-feat-audio-story-mvp-plan.md`), which holds their full context; each entry names its plan ID.

# Foundation decisions

## D-001 — International-first product

**Status:** Approved

English is the primary product and commercial language.

Hebrew support is required for local MVP validation, but Hebrew-specific optimization must remain lightweight and must not drive the architecture.

## D-002 — No real-time story generation during listening

**Status:** Approved and permanent product boundary

The product will not generate stories in real time while a child is listening.

## D-003 — No open-ended child-facing conversational AI

**Status:** Approved and permanent product boundary

The product will not expose a child to open-ended conversational AI or unrestricted child-to-model interaction.

## D-004 — Parent approval is a hard content boundary

**Status:** Approved

Generated content must be reviewed or approved through the parent-controlled flow before it becomes child-accessible.

## D-005 — Software-first MVP

**Status:** Approved

The four-week MVP validates the software experience.

Final physical hardware, firmware, Bluetooth, manufacturing, and industrial design are outside MVP scope.

## D-006 — Provider-agnostic architecture

**Status:** Approved

LLM, TTS, persistence, and other external capabilities must be accessed through explicit interfaces and adapters where practical.

Domain and business logic must not depend directly on a single provider SDK.

## D-007 — Structured story data first

**Status:** Approved

Generated stories are represented as structured data first.

Prose and audio are derived outputs.

## D-008 — Hebrew narration is a validation problem, not a localization program

**Status:** Approved

The Hebrew MVP must be usable for meaningful local child testing.

If AI TTS quality in Hebrew is insufficient without disproportionate tuning, a limited manually recorded Hebrew story set is an acceptable MVP fallback.

## D-009 — Reuse before invent

**Status:** Approved

Research must investigate proven products, adjacent patterns, APIs, SDKs, managed services, and reusable components before recommending custom development.

Build-from-scratch requires explicit justification.

## D-010 — GitHub repository is the sole source of truth

**Status:** Approved

The repository is authoritative for:

- Product scope.
- Architecture.
- Decisions.
- Code.
- Tests.
- Project status.

Conversation history, uploaded documents, model memory, and local notes are not authoritative unless reflected in the repository.

## D-011 — Human approval at decision boundaries

**Status:** Approved

Routine execution inside an approved delivery does not require repeated Product Owner approval.

Explicit approval is required for material changes to scope, architecture, acceptance criteria, dependencies, irreversible data operations, credentials, production deployment, or other high-impact changes.

## D-012 — Independent Builder, Reviewer, and QA roles

**Status:** Approved

Builder internal tests do not replace independent review or QA.

Reviewer and QA roles remain distinct from implementation.

## D-013 — Claude Code is the current default Builder

**Status:** Approved operating choice, not an architectural dependency

Claude Code is the current default Builder while it remains effective.

The Builder role must remain replaceable.

## D-014 — Selective multi-model research

**Status:** Approved

Use one researcher by default for narrow questions.

Use parallel independent research only for high-impact, uncertain, fast-changing, conflicting, safety-sensitive, or costly-to-reverse decisions.

# MVP plan decisions

## Product

- **D-01 Branching is in the MVP** (Key Decision). Chosen by the Product Owner over a linear-only MVP.
- **D-02 Fixed story shapes filled by the generator.** Chosen over model-designed trees and outline-then-write.
- **D-03 Upfront picks swap scenes inside one story; Shape 3 uses full 2×2 picks (8 paths).** Pruning removes paths but not content and makes the ritual inconsistent for young children.
- **D-04 A linear control shape** tests whether children value branching.
- **D-05 Target age 3–6 (pre-readers); choices are narrated with built-in icons.**
- **D-06 Child mode is a simple full-screen browser mode on the parent session, streaming online.** The offline dedicated device is the long-term direction and is not built now; the child-scoped access path keeps it replaceable.
- **D-07 Parent UI in English; Hebrew only for story text and narration.**
- **D-08 Data minimization, consent naming providers, invite-only pilot.**
- **D-09 Content safety: rule checks plus a separate AI review; parent approval is the final gate.**
- **D-10 ElevenLabs and Google Cloud TTS are both tested; the benchmark picks per language.**
- **D-11 The pilot measures category, personalization, approval and branching demand separately.** Baseline stories, a "Quick approve" interest test and the linear shape support this.
- **D-12 Israel is the pilot market, not the product market.** English stays the reference path; Israel-only product changes need an explicit decision.
- **D-13 Haredi and Arab segments are outside the initial pilot; device-owner cohorts are tagged, not required.**

## Technical

- **T-01 Layered modular monolith** (KTD1): Next.js 16 + TypeScript, Supabase, Vercel; import boundaries enforced by ESLint.
- **T-02 One versioned JSON document per story version, validated by Zod** (KTD2).
- **T-03 Own small AI interface with one Anthropic adapter** (KTD3). Chosen over Vercel AI SDK: the MVP runs one LLM provider, responses are validated with Zod anyway and retries live in the job table.
- **T-04 Safety pipeline: rules, then AI review, then one automatic retry** (KTD4).
- **T-05 A small job table with exactly two job kinds** (KTD5). Not a job framework.
- **T-06 Two TTS adapters behind one port; voice per language from config** (KTD6).
- **T-07 Child mode behind the `ChildLibrary` service** (KTD7).
- **T-08 Online playback with a published-version manifest** (KTD8).
- **T-09 Supabase Auth magic links, invite-only, row-level security everywhere** (KTD9).
- **T-10 Migrations live in `supabase/migrations`** (KTD10). The Supabase CLI requires this path; it deviates from the workplan's top-level `/migrations`.
- **T-11 Pilot events in our own append-only table; no third-party analytics** (KTD11).
- **T-12 Story length enforced by word budgets per slot and language** (KTD12).
- **T-13 Tests: Vitest, Playwright, local Supabase** (KTD13).
- **T-14 Built-in icons from Twemoji (CC BY 4.0)** (KTD14).
- **T-15 Approved dependency list** (KTD15). Anything outside it needs approval.
- **T-16 Repository docs replace the .docx as the source of truth** (KTD16). The original is in `docs/archive/`.

## Run-readiness decisions (2026-09-29)

Context: `docs/plans/2026-09-29-001-mvp-run-readiness-plan.md` and `docs/research/llm-selection/synthesis.md`.

- **D-14 PR #1 is superseded.** Its product-contract drafts conflict with the MVP plan (for example ages 1–5 vs 3–6) and are not adopted; its research notes are kept as evidence in `docs/research/story-choice/`.
- **D-15 Independent QA is a separate QA agent working from a written checklist**, with the Product Owner spot-checking on a real device. It is separate from the builder's own tests (workplan section 6).
- **D-16 Child library cards stay icon-only for the pilot**, revisited after the dry run.
- **T-17 LLM provider: Anthropic. Claude Opus 5.5 writes stories (effort `medium`); Claude Sonnet 5.5 does the safety review (effort `low`).** Chosen by two independent research reports; confirmed or changed by the Audio Stories bake-off before the pilot. Replaces the `claude-opus-5` default.
- **T-18 An OpenAI adapter (GPT-6.1 Sol) is built behind the existing ports** as the bake-off challenger and a production failover. This adds the `openai` SDK to the approved dependency list (amends T-15).
- **T-19 Google Gemini is not used** while its API terms prohibit services "directed towards or likely to be accessed by" under-18s; revisit only if legal review clears it.
