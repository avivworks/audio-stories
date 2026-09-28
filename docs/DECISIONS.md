# Decisions

Short records of decisions. The plan (`docs/plans/2026-09-28-1318-feat-audio-story-mvp-plan.md`) holds full context; each entry names its plan ID.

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
