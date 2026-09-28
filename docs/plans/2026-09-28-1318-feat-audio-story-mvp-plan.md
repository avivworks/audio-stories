---
title: Audio Story MVP - Plan
type: feat
date: 2026-09-28
topic: audio-story-mvp
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-brainstorm
execution: code
---

# Audio Story MVP - Plan

## Goal Capsule

- **Objective:** A parent in the pilot can turn their own world, characters and rules into a short audio story, approve it, and hand a tablet or phone to a 3–6-year-old who plays it alone, making picture-based choices, with nothing reaching the child that the parent did not approve, and the pilot can tell which parts of that experience families actually value.
- **Means:** A Next.js and Supabase modular monolith with provider interfaces for LLM and TTS, a small database job table for generation and narration, and an online web child player (KTD1–KTD8).
- **Product authority:** The Product Owner (the user). The source workplan is `audio_story_mvp_workplan_v6.docx` (moved to `docs/archive/` by U1); its permanent product boundaries, MVP exclusions, architecture principles and Builder coding rules bind this plan unless a Key Decision records a change.
- **Market framing:** Israel is the pilot and validation market; the product is international. See Pilot Market vs Product Market.
- **Stop conditions:** Stop and raise a decision when implementation would change a Requirement, add a dependency not listed in KTD15, build offline, device-pairing or hardware infrastructure, or add Israel-specific product behavior.
- **Execution profile:** One scoped unit at a time per the workplan's Builder rules; units ship in the dependency order under Phased Delivery. The narration benchmark (U12) must report before main pilot recruitment.
- **Open blockers:** None.

---

## Product Contract

**Product Contract preservation:** changed: R7 (linear control shape added), R11 (separate AI safety review), R21 (voice chosen per language by benchmark), R22 and R25 (online web child mode, no offline), AE5 (online resume), new R32–R40 and AE7–AE10 — per Product Owner decisions on 2026-09-28.

### Summary

A parent web app plus a simple full-screen child mode on a phone or tablet.
The parent sets up a minimal profile for a child aged 3–6, describes a world, characters and content rules, and the system fills one of four fixed story shapes (one linear control, three branching) in English or Hebrew.
The parent reviews the story segment by segment, edits or regenerates it, and approves; the approved version is locked, narrated per segment, and published to the child.
The child streams published stories, makes up to two picture-based picks before the story and one narrated two-way choice mid-story, and the pilot records enough behavior to separate demand for the category, for personalization, for parent approval and for branching.

### Problem Frame

The workplan defines the product: parent-controlled generation, a hard approval gate, and a device-like child experience, validated in four weeks with English as the reference language and Hebrew for local child tests.
It leaves open whether the story is interactive, what the child's device is, how a pre-reader chooses, and what approval covers.
Market research found every part of the loop in some product, but no product combining them. Lunii and Yoto use hand-authored, bounded structures with picture or button choices. AI story products such as the Tonies AI generator test, Poe the AI Story Bear and Whylo generate personalized linear audio, sometimes with a parent review step, and play it screen-free. AI products with choices (Fableoo, Geni) generate live while the child plays.
This MVP tests the combination nobody ships: generated stories in a Lunii-like bounded branching structure, pre-generated in full, with the parent approving every segment before the child can hear it.
Because personalization, parent review and screen-free audio each exist elsewhere, the pilot must show which of those parts families value, not only that the flow works.

### Pilot Market vs Product Market

- The pilot runs in Israel because that is where families can be recruited and observed. The product is international, and English remains the reference path for quality, evaluation and positioning.
- In Israel the device category is present but niche (Yoto ships officially; Tonies arrive by personal import) and has no Hebrew content library, so local enthusiasm may reflect "Hebrew content on a screen-free player" rather than this product's model.
- A lack of local competitors is not evidence of global differentiation. Pilot conclusions about AI personalization, approval and branching must hold in the English cohort before they inform international positioning.
- Product changes that serve only the Israeli pilot require an explicit decision; Hebrew stays a content and provider concern (R27).

### Actors

- A1. Parent: creates child profiles and stories, reviews, edits, approves, publishes and removes stories. Pilot parents are invited.
- A2. Child (3–6, pre-reader): plays published stories in child mode and makes choices by tapping icons.
- A3. Story generator: the LLM behind a provider interface; produces structured story content from parent inputs and reviews it for safety.
- A4. Narrator: a TTS provider behind a provider interface, or an uploaded human recording.
- A5. Pilot operator (the team): invites parents, publishes baseline stories, tags families, runs the narration benchmark and reads pilot metrics.

### Key Decisions

- **Branching is in the MVP.** (session-settled: user-directed — chosen over a linear MVP with a branch-ready schema: interactivity is part of the core experience being validated.) Governs R6–R10.
- **Fixed story shapes, filled by the generator.** (session-settled: user-approved — chosen over model-designed trees and outline-then-write: predictable review time, audio cost and validation for pre-readers.) Governs R6, R7.
- **Upfront picks plus one mid-story choice; upfront picks swap scenes inside one story.** (session-settled: user-directed — chosen over separate full stories per pick: keeps unique content, review and narration small.) Governs R7, R8.
- **Shape 3 uses the full 2×2 upfront picks (8 paths), not Lunii-style pruning (6 paths).** Pruning removes paths but not content, adds a conditional second question and uneven lengths, and makes the ritual inconsistent for a young child; the cap is stated in segments. Governs R7.
- **A linear control shape sits alongside the branching shapes.** (session-settled: user-directed — chosen over branching-only: tests whether children value branching, one of the few potential differentiators.) Governs R7, R39.
- **Target age 3–6, pre-readers.** (session-settled: user-directed — chosen over 5–8: the MVP is designed for pre-readers.) Governs R9, R10, R24.
- **Choices use narration plus a built-in icon set.** (session-settled: user-approved — chosen over AI-generated images and plain colored buttons: works for pre-readers without an image provider or image review.) Governs R9.
- **Child mode is a simple full-screen web mode on the parent's signed-in session, streaming audio online.** (session-settled: user-directed — chosen over device accounts, pairing and offline caching: the dedicated offline child device is the long-term direction but not MVP scope, and the MVP must not assume this is the final child authentication model.) Governs R22, R25, R32.
- **Parent UI in English; Hebrew only for story text and narration.** (session-settled: user-approved — chosen over a bilingual RTL parent UI.) Governs R26.
- **Data minimization plus consent, invite-only pilot.** (session-settled: user-approved — chosen over name pseudonymization and deferring privacy.) Governs R1–R3, R29.
- **Stack: TypeScript, Next.js, Supabase (Postgres, auth, storage), Vercel.** (session-settled: user-approved — chosen over self-assembled Postgres/auth/storage and a Python backend: one language, managed auth, storage and migrations.) Governs R30.
- **Content safety is rule checks plus a separate AI safety review, with parent approval as the final gate.** (session-settled: user-approved — chosen over a separate moderation vendor.) Governs R11, R28.
- **ElevenLabs and Google Cloud TTS are both tested; the narration benchmark picks the provider and voice per language.** (session-settled: user-directed — chosen over assuming one provider for both languages.) Governs R21, R40.
- **Narration is a per-segment narration source, generated or uploaded.** A hand recording is not a TTS provider. Governs R19, R20, R34.
- **Edits after approval create a new version; the published version stays live until the replacement is published.** Governs R14, R16.
- **The pilot measures four kinds of demand separately: the category, personalization, approval and branching.** (session-settled: user-approved — chosen over measuring only whether the flow works: global differentiation is narrow and Israeli novelty could mask it.) Governs R34–R39.
- **Pilot families: cohorts are tagged, not required; a small English-speaking cohort is included; Haredi and Arab segments are out of the initial pilot.** (session-settled: user-directed — chosen over balanced recruitment quotas: recruitment must stay easy.) Governs R35, R38.

### Requirements

**Parent account and child profile**

- R1. Parent accounts exist only for invited pilot parents.
- R2. Before first use, the parent sees and accepts a consent step that names the AI providers that receive story inputs.
- R3. A child profile holds only a nickname, an age band within 3–6, and story preferences; no birthdate, photo or location is collected.
- R4. A parent can create and select among multiple child profiles, and each story belongs to one child profile.

**Story inputs and generation**

- R5. For each story the parent provides a world, characters, preferences, content rules, the story language (English or Hebrew), and a story shape.
- R6. The generator fills the chosen shape and returns structured story content; the prose and audio are derived from that structure.
- R7. The MVP offers exactly four shapes. Linear: 3 story segments in order, no picks or choices (3 segments, 0 prompts, 1 path). Shape 1: a shared story, one mid-story choice, 2 endings (3 segments, 1 prompt, 2 paths). Shape 2: one upfront pick with 2 options, a shared middle, one mid-story choice, 2 endings (6 segments, 2 prompts, 4 paths). Shape 3: two upfront picks with 2 options each, a shared middle, one mid-story choice, 2 endings (8 segments, 3 prompts, 8 paths). No shape exceeds 8 story segments and 3 prompts.
- R8. Each upfront pick option owns exactly one pick-bound scene; a pick-bound scene may refer to its own pick only, and shared scenes and endings refer to no pick.
- R9. Every pick and choice has exactly 2 options, each with an icon from the built-in icon set that shows the choice, not the outcome, and a narrated prompt that names both options.
- R10. Each path plays for roughly 3–6 minutes, and vocabulary and themes fit the child's age band.
- R11. Generated content passes rule checks (structure, shape, R8, R9, R10 length) and a separate AI safety review against the parent's content rules and the age band before it is saved; content that fails is never shown as a reviewable story.

**Review, approval and publishing**

- R12. The parent reviews a story by segment (shared scenes once, pick-bound scenes and endings side by side) and can preview any full path.
- R13. The parent can edit the text of any segment or prompt, and can regenerate the whole story with an optional note; regeneration of a single segment is not offered.
- R14. Approval locks a specific story version; any later edit or regeneration creates a new draft version.
- R15. Narration starts only after approval and produces audio for every segment and prompt of the approved version.
- R16. A story version becomes visible to the child only when it is approved and every segment and prompt has audio; a previously published version of the same story stays playable until then.
- R17. The parent can remove a published story from the child's library.
- R18. The parent sees the status of generation and narration, including failures, and can retry a failed step.

**Narration**

- R19. Each segment and prompt has one narration source: generated by a TTS provider or uploaded as a recording.
- R20. The parent can upload recordings for an approved version, which is the Hebrew fallback when TTS quality is insufficient.
- R21. The TTS provider and voice are configured per language at the provider layer, set from the narration benchmark (R40), and never chosen in story or domain logic.

**Child mode**

- R22. Child mode runs full-screen in the browser on a phone or tablet, on the parent's signed-in session, tied to one child profile; leaving child mode requires a parent gate. It can be added to the home screen but has no offline support.
- R23. The child library shows only published stories for that child profile, as pictures.
- R24. Playback runs: upfront picks (if any) → pick-bound and shared scenes → mid-story choice (if any) → chosen ending; the child picks by tapping one of two large icon buttons after the narrated prompt.
- R25. Audio streams online; if playback is interrupted, it resumes at the start of the current segment. Published audio is stored as unchanging per-version files so a later offline device can download published stories without a data migration.
- R32. Child mode reads stories only through a child-scoped access path (published stories for one child profile), so a later device credential can replace the parent session without changing story or playback logic.
- R33. If the child does not choose, the prompt repeats once and the buttons then wait; the player never chooses for the child.

**Language**

- R26. Story text and narration can be English or Hebrew per story; parent screens are English, with UI strings kept out of code so a Hebrew UI can be added later.
- R27. No Hebrew-specific handling may enter domain logic; language behavior lives at the content and provider layer.

**Safety, privacy and providers**

- R28. Nothing generated reaches child mode without passing R11 and parent approval (R14, R16).
- R29. Only the nickname, age band, preferences and story inputs are sent to AI providers.
- R30. The LLM and TTS are used only through provider interfaces with at least one adapter each; adding a second provider changes no domain or application logic.
- R31. Provider failures are distinguishable as retryable provider failure, validation failure, or product/business failure, and none leaves a story in an inconsistent state.

**Pilot content and measurement**

- R34. The pilot operator can publish a small set of non-personalized baseline stories (team-written, narrated by upload or TTS) that parents can add to a child's library; the child sees them like any other story.
- R35. The baseline set includes at least one English story.
- R36. The review screen offers a "Quick approve" option that records the parent's interest and explains that review is required during the pilot; it never bypasses review (R14).
- R37. The system records pilot events without story text: review time, edits, regenerations, discarded drafts, quick-approve taps, approvals, plays, completions, replays, picks and choices made, time to choose, unanswered prompts, story shape, and baseline versus generated.
- R38. The pilot operator can tag a family as an existing Yoto, Tonies or similar user and by language cohort; tags are optional and never required to join.
- R39. Pilot metrics can be reported per demand question: category (baseline stories), personalization (generated versus baseline), approval (review behavior and quick-approve taps), and branching (linear versus branching shapes, and replays that take a different path), split by language cohort and tag.
- R40. Before main pilot recruitment, a narration benchmark runs both TTS providers on shared English and Hebrew scripts with children aged about 3–6 and records naturalness, pronunciation, whether children follow the narration comfortably, pleasantness for repeated listening, and handling of names and dialogue.

### Story Shape 3

Shape 3 at full size. Shapes 1 and 2 drop the upfront picks they do not use, and Linear has no prompts (R7).

```mermaid
flowchart TB
  O[Opening - shared] --> PA{Pick A prompt}
  PA -->|A1| SA1[Scene A1]
  PA -->|A2| SA2[Scene A2]
  SA1 --> PB{Pick B prompt}
  SA2 --> PB
  PB -->|B1| SB1[Scene B1]
  PB -->|B2| SB2[Scene B2]
  SB1 --> M[Middle - shared]
  SB2 --> M
  M --> C{Mid-story choice prompt}
  C -->|1| E1[Ending 1]
  C -->|2| E2[Ending 2]
```

In the MVP the upfront picks are asked back to back before playback starts; the diagram shows which scene each pick controls.

### Story Version Lifecycle

```mermaid
stateDiagram-v2
  [*] --> Generating
  Generating --> InReview: passes rule checks and safety review
  Generating --> Failed: provider, validation or safety failure
  Failed --> Generating: retry
  InReview --> InReview: edit segment
  InReview --> Generating: regenerate with note
  InReview --> Discarded: parent discards draft
  InReview --> Approved: parent approves (version locked)
  Approved --> Narrating
  Narrating --> Published: all segments and prompts have audio
  Narrating --> NarrationFailed
  NarrationFailed --> Narrating: retry or upload recording
  Published --> Removed: parent removes
```

An edit to an Approved or Published story starts a new version at InReview; the old Published version stays live until the new one reaches Published (R14, R16).

### Key Flows

- F1. Create a story
  - **Trigger:** Parent chooses "new story" for a child profile.
  - **Actors:** A1, A3
  - **Steps:** Parent enters world, characters, preferences, content rules, language and shape; generation and safety review run in the background; a passing result becomes a draft in review; a failure is shown with a retry.
  - **Covers:** R5–R11, R18
- F2. Review, approve and publish
  - **Trigger:** A draft is in review.
  - **Actors:** A1, A4
  - **Steps:** Parent reviews segments and previews paths; edits text or regenerates; approves; narration runs per segment, or the parent uploads recordings; the version publishes when all audio exists.
  - **Covers:** R12–R20, R36
- F3. Child plays a story
  - **Trigger:** Parent enters child mode for a child profile and hands over the device.
  - **Actors:** A2
  - **Steps:** Child taps a story picture; answers the upfront picks; listens; taps a mid-story choice; hears the ending; returns to the library.
  - **Covers:** R22–R25, R32, R33
- F4. Change a published story
  - **Trigger:** Parent edits or regenerates a published story.
  - **Actors:** A1
  - **Steps:** A new draft version is created; the child keeps playing the published version; the new version replaces it once approved and narrated.
  - **Covers:** R14, R16
- F5. Pilot setup and measurement
  - **Trigger:** The operator prepares the pilot.
  - **Actors:** A5
  - **Steps:** Operator runs the narration benchmark and sets voices; publishes baseline stories; invites parents and tags families; reads metrics per demand question during the pilot.
  - **Covers:** R1, R21, R34–R40

### Acceptance Examples

- AE1. **Covers R14, R16.** **Given** version 1 of a story is published, **when** the parent edits one ending, **then** a version 2 draft exists, the child still plays version 1, and version 2 replaces it only after approval and full narration.
- AE2. **Covers R15, R16, R18.** **Given** a Shape 3 story is approved, **when** TTS fails on scene B2, **then** the story is not visible to the child, the parent sees which segment failed, and a retry or an uploaded recording for B2 completes publishing.
- AE3. **Covers R11.** **Given** the generator returns a story with three endings for Shape 1, **when** checks run, **then** the output is rejected as a validation failure and the parent sees a retryable error, not a draft.
- AE4. **Covers R7, R8, R24.** **Given** a published Shape 3 story, **when** the child picks A2, then B1, then choice 2, **then** playback is opening → scene A2 → scene B1 → middle → ending 2, and no scene mentions A1 or B2.
- AE5. **Covers R25.** **Given** a child is listening online, **when** playback is interrupted mid-scene and resumed, **then** it restarts at the start of that scene with the same picks.
- AE6. **Covers R22.** **Given** the device is in child mode, **when** the child tries to leave it, **then** the parent gate blocks them.
- AE7. **Covers R36, R37.** **Given** a draft in review, **when** the parent taps Quick approve, **then** the tap is recorded, the parent is told review is required during the pilot, and the story is not approved.
- AE8. **Covers R7, R24.** **Given** a published Linear story, **when** the child plays it, **then** all 3 segments play in order with no prompts.
- AE9. **Covers R34, R39.** **Given** the operator published a baseline story and a parent added it, **when** the child plays it, **then** it looks like any other story to the child and its plays are counted as baseline in the metrics.
- AE10. **Covers R33.** **Given** the mid-story prompt has played, **when** the child taps nothing, **then** the prompt repeats once, the buttons keep waiting, and an unanswered prompt is recorded.

### Success Criteria

- A new pilot parent completes F1 and F2 without developer explanation.
- A child aged 3–6 completes F3, including picks and the mid-story choice, without adult help.
- A second LLM or TTS provider can be added without changing domain or application logic.
- Hebrew stories are good enough to run meaningful local child tests, by TTS or by the upload fallback; English remains the reference path.
- The pilot can answer each of the four demand questions (R39) separately, with the English cohort reported apart from the Hebrew cohort.
- Automated evaluation can check shape conformance, pick-neutrality (R8), age fit and content rules across English and Hebrew cases.

### Scope Boundaries

**Deferred for later**

- Offline playback, local audio caching and download, device accounts and pairing; these belong to the dedicated child device.
- AI-generated images, model-designed story shapes, per-segment regeneration.
- Hebrew parent UI and RTL parent layout.
- A real quick-approve path; R36 only measures interest.
- More than 2 options per choice, more than one mid-story choice, and inventory or trait mechanics.
- Exporting stories to Yoto or Tonies.

**Outside the initial pilot**

- Haredi and Arab community segments.
- Balanced recruitment quotas for existing device owners.

**Outside this product's identity** (from the workplan's permanent boundaries)

- Generation while the child is listening; every reachable path is generated, approved and narrated before publishing.
- Open-ended or conversational child-facing AI, and child speech input.

### Dependencies / Assumptions

- Pick-local influence reads as coherent to young children: a pick changes one scene while the rest of the story stays neutral. Evaluation must test this; if it fails, letting a pick own more than one scene is a product decision.
- Hero picks force shared scenes to avoid naming the hero; the generator is instructed accordingly, and place, companion or object picks are the preferred examples.
- English TTS quality is acceptable with at least one provider; Hebrew TTS feasibility is decided by R40, with uploaded recordings as the accepted fallback. A recorded Shape 3 story needs 11 recordings, so any recorded Hebrew set should favour Linear and Shapes 1–2.
- Pilot families and the benchmark children are recruited by the Product Owner; the software supplies tools, not recruitment.

### Sources / Research

- `audio_story_mvp_workplan_v6.docx` — product objective, boundaries, exclusions, architecture principles, coding rules, D1–D25.
- Lunii My Fabulous Storyteller: pre-story picks shown as pictures with no words, 2–3 minute stories, pre-authored. https://support.lunii.com/hc/en-us/articles/360002274097-How-does-My-Fabulous-Storyteller-work, https://www.gearbrain.com/lunii-review-toy-audio-story-2556891782.html
- Lunii pack format (community STUdio editor): a graph of stage nodes and action nodes. https://github.com/marian-m12l/studio/blob/master/README.md
- Yoto interactive cards: 2–3 options per decision, icons that represent the choice rather than the result. https://yoto.space/tutorials/post/how-to-make-an-interactive-story-yGWSd8O2nkbYDmN
- Closest partial loops: Tonies AI generator test (2023) https://www.mynewsdesk.com/us/tonies/pressreleases/tonies-r-explores-ai-based-content-generator-in-a-test-with-up-to-1000-users-3276746; Poe the AI Story Bear https://thetoyinsider.com/skyrocket-poe-ai-story-bear-review/; Whylo https://apps.apple.com/us/app/niety-yoto-ai-story-generator/id6758919524; Geni https://makerfaire.com/yearbook/projects/geni:aistorytellingtoyforkids-2025/; Fableoo https://www.fableoo.com/
- Yoto Make Your Own cards support community-made branching audio. https://yoto.space/yoto-life/post/free-interactive-d-d-audio-similar-to-the-d-d-forge-your-quest-card-by-g545jVbRA7ZvEM3
- Israel: Yoto ships officially and has an Israeli parent community; no Hebrew content from Yoto or Tonies; parents load their own. https://www.themarker.com/technation/2026-04-07/ty-article-magazine/0000019d-5dc7-db3c-a3df-ddc7e78f0000, https://yoto.space/ideas-wall/post/cards-in-hebrew-nalDOsNGQz1sXIo
- The major pre-reader products reviewed (Lunii, Yoto) use bounded, pre-authored branching structures; the sample is small.

---

## Planning Contract

### Key Technical Decisions

- KTD1. **Layered modular monolith with enforced dependency direction.** One Next.js 16 (App Router) TypeScript app with the workplan's `src/domain`, `src/application`, `src/interfaces`, `src/infrastructure`, `src/ui` and `src/schemas` folders. ESLint's built-in `no-restricted-imports` blocks domain and application code from importing Next.js, Supabase or provider SDKs, so the boundary is checked on every lint run rather than by convention.
- KTD2. **A story version is one versioned JSON document validated by Zod.** Shapes are data templates in the domain with stable slot keys (`opening`, `pickA.1`, `pickA.2`, `pickB.1`, `pickB.2`, `middle`, `choice.1`, `choice.2`, plus prompt slots). The document carries `schemaVersion`, text per slot, and option labels and icon keys per prompt. Path enumeration, rule checks (R11) and lifecycle transitions are pure domain functions. One document per version keeps "approve locks the version" trivial and matches the Lunii-style graph.
- KTD3. **Own small AI interface with one Anthropic adapter.** (session-settled: user-approved — chosen over Vercel AI SDK behind the same interface: the MVP runs one LLM provider, responses are validated with Zod anyway, and retries live in the job table, so the SDK's multi-provider value arrives only with a second provider.) Ports `StoryGenerator` and `ContentReviewer` live in `src/interfaces`; the adapter uses the official `@anthropic-ai/sdk` with structured output derived from the Zod schema; the model id comes from environment configuration. Contract tests define what any future adapter must pass. Governs R6, R11, R30.
- KTD4. **Safety pipeline: rules, then AI review, then one automatic retry.** A generation job runs generate → domain rule checks → `ContentReviewer` review with the parent's content rules and age band. On a rule or review failure it regenerates once with the failure reasons as a note, then stops at `Failed` with a typed error the parent can retry (R18, R31). The reviewer is a separate call with its own prompt, not the generator checking itself. Governs R11, R28.
- KTD5. **A deliberately small job table, not a job framework.** (session-settled: user-directed — chosen over Supabase Queues or a hosted job service, with the condition that it stays small and only serves operations that need async retry.) One `jobs` table with exactly two kinds: `generate_version` and `narrate_clip`. A Postgres function claims a job with `FOR UPDATE SKIP LOCKED`, and jobs track attempts, next-run time and last error. A Next.js route handler processes claimed jobs; it is triggered right after enqueue via Next.js `after()` and by a Supabase `pg_cron` + `pg_net` ping every minute as a retry sweep. No generic handler registry, priorities or scheduling features. Governs R15, R18, R31.
- KTD6. **Two TTS adapters behind one narration port; voice per language from config.** (session-settled: user-directed — chosen over a single assumed provider.) `NarrationSynthesizer` port with an ElevenLabs adapter (REST via `fetch`) and a Google Cloud TTS adapter (`@google-cloud/text-to-speech`). A config map `language → provider + voice + settings` is set after U12's benchmark. Output is MP3 mono at a speech-quality bitrate. Uploaded recordings are a second narration source, not a TTS adapter. Governs R19–R21, R30.
- KTD7. **Child mode on the parent session, behind a child-scoped access path.** (session-settled: user-directed — chosen over device accounts and pairing.) The child UI calls one application service, `ChildLibrary`, that takes a child profile id and returns only published versions and signed audio URLs. In the MVP it authorizes through the parent's Supabase session and row-level security; a later device credential replaces only that authorization. The parent gate is press-and-hold plus a simple arithmetic question. Governs R22, R23, R32.
- KTD8. **Online playback with a published-version manifest.** (session-settled: user-directed — chosen over service-worker caching and byte-range handling.) Audio files live in a private Supabase Storage bucket at unchanging per-version paths (`stories/{storyId}/versions/{versionId}/{slotKey}.mp3`). Publishing writes a manifest (slots in order, audio paths, durations) on the version, which later offline download can reuse. The player reuses a single audio element for consecutive segments so iOS keeps playing after the first tap. Governs R25.
- KTD9. **Supabase Auth with magic links, invite-only, and row-level security everywhere.** Public sign-up is disabled; the operator invites parents with Supabase's admin invite API through an operator script. An operator flag on the parent profile gates the operator pages. Row-level security on every parent-owned table is the authorization mechanism, tested directly. Governs R1, R2, R38.
- KTD10. **Supabase CLI migrations under `supabase/migrations`.** The Supabase CLI requires this location, a deviation from the workplan's top-level `/migrations` that U1 records in `docs/DECISIONS.md`. Every schema change is a versioned migration from the first commit (workplan rule).
- KTD11. **Pilot events in our own append-only table; no third-party analytics.** The `pilot_events` table holds event type, timestamps, parent, child profile, story, version and structural references only, with no story text (R29, R37). Metrics are SQL views with a CSV export on an operator page. This keeps children's data with the providers the consent names and avoids a new vendor.
- KTD12. **Length is enforced by word budgets per slot and language.** Budgets derive from a 3–6 minute path at a slow narration pace for young children, with separate English and Hebrew budgets; actual durations are recorded from narration and reported to evaluation. Governs R10.
- KTD13. **Test stack: Vitest, Playwright, local Supabase.** Vitest for unit, contract and integration tests; integration tests run against a local Supabase started by the CLI; Playwright covers parent and child end-to-end flows with provider adapters replaced by recorded fixtures. Live-provider checks are opt-in scripts, never part of the default run.
- KTD14. **Built-in icon set from Twemoji graphics (CC BY 4.0).** About 40 curated icons stored as static SVG files with stable keys; the icon key list is an enum in the story schema, and the generator is given the list. Attribution goes in the app's about page and `docs/`. Governs R9.
- KTD15. **Dependencies approved through this plan.** `next`, `react`, `react-dom`, `typescript`, `tailwindcss`, `@supabase/supabase-js`, `@supabase/ssr`, `zod`, `@anthropic-ai/sdk`, `@google-cloud/text-to-speech`, `vitest`, `@playwright/test`, `eslint`, the Supabase CLI (dev) and the Twemoji SVG assets. Anything else needs approval per the workplan's Builder rules.
- KTD16. **Repository docs become the source of truth.** U1 converts the workplan into `docs/PRD.md`, `docs/MVP_SCOPE.md`, `docs/ARCHITECTURE.md`, `docs/DATA_MODEL.md`, `docs/DECISIONS.md` and `docs/EVALUATION.md`, moves the .docx to `docs/archive/`, and uses `docs/plans/` for plans and task specs.

### High-Level Technical Design

Component boundaries and dependency direction:

```mermaid
flowchart TB
  subgraph UI[src/ui]
    PUI[Parent app]
    CUI[Child mode]
    OUI[Operator pages]
  end
  subgraph APP[src/application]
    SS[Story service]
    CL[ChildLibrary]
    JR[Job runner]
    PM[Pilot metrics]
  end
  subgraph DOM[src/domain]
    SH[Shapes and paths]
    RC[Rule checks]
    LC[Version lifecycle]
  end
  subgraph PORTS[src/interfaces]
    SG[StoryGenerator]
    CR[ContentReviewer]
    NS[NarrationSynthesizer]
    RP[Repositories and storage]
  end
  subgraph INF[src/infrastructure]
    AN[Anthropic adapter]
    EL[ElevenLabs adapter]
    GT[Google TTS adapter]
    SB[Supabase adapters]
  end
  PUI --> SS
  CUI --> CL
  OUI --> PM
  SS --> DOM
  JR --> DOM
  SS --> PORTS
  JR --> PORTS
  CL --> PORTS
  PM --> PORTS
  AN -.implements.-> SG
  AN -.implements.-> CR
  EL -.implements.-> NS
  GT -.implements.-> NS
  SB -.implements.-> RP
```

Generation, approval, narration and publishing:

```mermaid
sequenceDiagram
  participant P as Parent
  participant S as Story service
  participant J as Jobs table and runner
  participant L as LLM adapter
  participant T as TTS adapter
  P->>S: submit inputs
  S->>J: enqueue generate_version
  J->>L: generate structured story
  J->>J: rule checks (domain)
  J->>L: safety review
  J-->>S: version InReview or Failed
  P->>S: edit, regenerate or approve
  S->>J: on approve, enqueue narrate_clip per slot
  J->>T: synthesize clip
  J->>J: store audio, record duration
  J-->>S: last clip done: write manifest, publish
```

Data model (entities, not final columns):

```mermaid
erDiagram
  PARENT ||--o{ CHILD_PROFILE : has
  PARENT ||--o{ CONSENT : accepts
  PARENT ||--o{ FAMILY_TAG : tagged
  CHILD_PROFILE ||--o{ STORY : owns
  CHILD_PROFILE ||--o{ LIBRARY_ENTRY : library
  STORY ||--o{ LIBRARY_ENTRY : listed_in
  STORY ||--o{ STORY_VERSION : versions
  STORY ||--o| STORY_VERSION : published_version
  STORY_VERSION ||--o{ NARRATION_ASSET : audio_per_slot
  STORY_VERSION ||--o{ JOB : processed_by
  PARENT ||--o{ PILOT_EVENT : emits
  BENCHMARK_RUN ||--o{ BENCHMARK_RATING : collects
```

Baseline stories are stories owned by the operator and marked baseline; adding one to a child's library creates a library entry linking it to that child profile without copying it. The child library (KTD7) is the union of the profile's own published stories and its library entries.

### Output Structure

```text
docs/
  PRD.md  MVP_SCOPE.md  ARCHITECTURE.md  DATA_MODEL.md  DECISIONS.md  EVALUATION.md
  archive/audio_story_mvp_workplan_v6.docx
  plans/
src/
  domain/story/            # shapes, paths, rule checks, lifecycle
  application/             # story service, child library, job runner, pilot metrics
  interfaces/              # StoryGenerator, ContentReviewer, NarrationSynthesizer, repositories
  infrastructure/
    llm/anthropic/
    tts/elevenlabs/  tts/google/
    supabase/
  schemas/story/v1/
  ui/parent/  ui/child/  ui/operator/
  app/                     # Next.js routes (thin, call application services)
public/icons/              # Twemoji SVG subset
supabase/migrations/
evaluation/                # eval cases and benchmark scripts
tests/unit/  tests/contract/  tests/integration/  tests/e2e/
scripts/                   # operator scripts (invite, seed)
README.md  .env.example
```

### Assumptions

- Anthropic's structured output handles the story schema in both English and Hebrew; if Hebrew output quality is poor, the port allows a second provider without domain changes.
- Supabase's paid starter tier is used for the pilot, since free projects pause after inactivity.
- Vercel function time limits comfortably cover one LLM call or one TTS clip per job.

### Deferred to Implementation

- Exact prompts per shape and language, tuned against the evaluation set.
- Exact word budgets per slot (KTD12) after the first narration durations are measured.
- The curated icon list and its keys.
- Exact retry backoff and maximum attempts.
- How long the player waits before repeating an unanswered prompt (R33), tuned in the first child sessions.
- Signed audio URL lifetime (KTD8).

---

## Implementation Units

### Unit Index

| U-ID | Title | Key files | Depends on |
|---|---|---|---|
| U1 | Repository docs as source of truth | `docs/*.md`, `README.md` | — |
| U2 | Project skeleton and automated checks | `package.json`, `eslint.config.mjs`, `supabase/config.toml` | U1 |
| U3 | Story domain: shapes, paths, rules, lifecycle | `src/domain/story/`, `src/schemas/story/v1/` | U2 |
| U4 | Database schema, row-level security, repositories | `supabase/migrations/`, `src/infrastructure/supabase/` | U2, U3 |
| U5 | Auth, invites, consent, child profiles | `src/app/(parent)/`, `scripts/invite-parent.ts` | U4 |
| U6 | AI interface and Anthropic adapter | `src/interfaces/`, `src/infrastructure/llm/anthropic/` | U3 |
| U7 | Job table runner and generation job | `src/application/jobs/`, `src/app/api/jobs/` | U4, U6 |
| U8 | Parent story creation and review UI | `src/ui/parent/`, `src/application/story-service.ts` | U5, U7 |
| U9 | Narration adapters, narration jobs, publishing | `src/infrastructure/tts/`, `src/application/narration/` | U7 |
| U10 | Child mode and player | `src/ui/child/`, `src/application/child-library.ts` | U8, U9 |
| U11 | Pilot events, baseline stories, family tags, metrics | `src/application/pilot/`, `src/ui/operator/` | U8, U10 |
| U12 | Narration benchmark tool | `evaluation/benchmark/`, `src/ui/operator/benchmark/` | U4, U9 adapters only |
| U13 | Evaluation suite | `evaluation/cases/`, `scripts/run-eval.ts` | U7 |
| U14 | Failure hardening, deployment, pilot readiness | `docs/ARCHITECTURE.md`, `docs/RUNBOOK.md` | U10, U11, U13 |

### U1. Repository docs as source of truth

- **Goal:** Replace the .docx with reviewable repository docs that Builders read before coding (workplan D1–D3).
- **Requirements:** KTD16; supports all Rs by recording them.
- **Dependencies:** None.
- **Files:** `docs/PRD.md`, `docs/MVP_SCOPE.md`, `docs/ARCHITECTURE.md`, `docs/DATA_MODEL.md`, `docs/DECISIONS.md`, `docs/EVALUATION.md`, `docs/archive/audio_story_mvp_workplan_v6.docx`, `README.md`.
- **Approach:**
  1. Convert the workplan sections into PRD (objective, boundaries, language strategy), MVP_SCOPE (scope, exclusions, this plan's Scope Boundaries) and ARCHITECTURE (principles, layering, KTDs).
  2. `DECISIONS.md` records each Key Decision and KTD in short ADR form, including the KTD10 migrations-folder deviation and the Pilot Market vs Product Market framing.
  3. `DATA_MODEL.md` describes the story schema and entities from the High-Level Technical Design; `EVALUATION.md` holds U13's set and thresholds once defined.
- **Test expectation:** none -- documentation only.
- **Verification:** Every Product Contract section and KTD is traceable to a doc; the .docx is archived, not deleted.

### U2. Project skeleton and automated checks

- **Goal:** The project boots locally and format, lint, type-check and tests run with one command (workplan D5).
- **Requirements:** KTD1, KTD10, KTD13, KTD15.
- **Dependencies:** U1.
- **Files:** `package.json`, `tsconfig.json`, `eslint.config.mjs`, `vitest.config.ts`, `playwright.config.ts`, `supabase/config.toml`, `.env.example`, `.github/workflows/checks.yml`, `src/app/page.tsx`, `tests/unit/smoke.test.ts`.
- **Approach:**
  1. Create the Next.js 16 app with strict TypeScript and Tailwind.
  2. Configure ESLint with `no-restricted-imports` rules enforcing KTD1's direction.
  3. Add scripts: `check` (format, lint, typecheck, unit tests), `test:integration`, `test:e2e`, `eval`.
  4. Initialize the Supabase CLI project and an empty first migration; add a GitHub Actions workflow running `check` for when a remote exists.
- **Execution note:** Mostly scaffolding; prove it with a boot and a passing `check` rather than unit coverage.
- **Test scenarios:**
  - A domain file importing `next` or `@supabase/supabase-js` fails lint.
  - `check` passes on the empty skeleton.
- **Verification:** A fresh clone installs, boots, and passes `check`; `.env.example` lists every variable with no secrets.

### U3. Story domain: shapes, paths, rules, lifecycle

- **Goal:** Pure, framework-free story logic every other unit builds on (workplan D2).
- **Requirements:** R6–R11, R14, R16, R24, R33; KTD2, KTD12, KTD14.
- **Dependencies:** U2.
- **Files:** `src/schemas/story/v1/story.ts`, `src/domain/story/shapes.ts`, `src/domain/story/paths.ts`, `src/domain/story/rules.ts`, `src/domain/story/lifecycle.ts`, `src/domain/story/icons.ts`, `tests/unit/story/*.test.ts`, `tests/unit/story/fixtures/`.
- **Approach:**
  1. Zod schema v1 for the story document; icon keys as an enum.
  2. Four shape templates (Linear, 1, 2, 3) with slot keys and prompt slots per R7.
  3. Path enumeration returns the ordered slots for a set of picks and a choice.
  4. Rule checks return typed failures: missing or extra slots, wrong option count, unknown icon, word budget exceeded, pick mention in a shared scene or ending, other-pick mention in a pick-bound scene (R8).
  5. Lifecycle transitions as an explicit state machine matching the Product Contract diagram; illegal transitions return a business error.
  6. Valid and invalid example payloads per shape (workplan D2 asks for these).
- **Execution note:** Implement test-first; this is the contract the LLM output and the player depend on.
- **Patterns to follow:** Lunii's stage/action node graph (Sources).
- **Test scenarios:**
  - Each shape's valid fixture passes the schema and rule checks.
  - Shape 1 output with three endings fails with a shape failure. Covers AE3.
  - Shape 3 path for picks A2, B1 and choice 2 returns opening, A2, B1, middle, ending 2. Covers AE4.
  - Linear path returns its 3 segments with no prompts. Covers AE8.
  - A shared middle that mentions pick A1's label fails the pick-neutrality rule.
  - Scene B1 mentioning pick A2's label fails; mentioning its own pick passes.
  - An icon key outside the set fails; a prompt with 3 options fails.
  - A segment over its word budget for Hebrew fails while the same word count passes for a larger budget, proving budgets are per language.
  - Approving a version in `Generating` is rejected; editing an `Approved` version produces a new draft rather than mutating it.
- **Verification:** All shapes, paths, rules and transitions are covered by unit tests with no framework imports.

### U4. Database schema, row-level security, repositories

- **Goal:** Persist parents, profiles, stories, versions, audio, jobs, events, tags and benchmark data with row-level security (workplan D11, D5 persistence baseline).
- **Requirements:** R1–R4, R14, R16, R25, R29, R32, R37, R38; KTD5, KTD8, KTD9, KTD10, KTD11.
- **Dependencies:** U2, U3.
- **Files:** `supabase/migrations/*_initial_schema.sql`, `supabase/migrations/*_rls.sql`, `supabase/migrations/*_jobs.sql`, `src/interfaces/repositories.ts`, `src/infrastructure/supabase/*.ts`, `tests/integration/rls.test.ts`, `tests/integration/repositories.test.ts`.
- **Approach:**
  1. Tables for the ER entities; the story version holds the JSON document, state, shape, language and manifest; the story points at its published version.
  2. Row-level security: a parent reads and writes only their own rows; operator-owned baseline stories, their published versions and library entries pointing at them are readable by all parents; pilot events are insert-only for parents and readable only by operators.
  3. The job-claim function (KTD5) and the storage bucket policy for per-version audio paths, including read access to published baseline audio for all parents.
  4. Repository adapters behind interfaces; external rows are validated with the Zod schema on read.
- **Test scenarios:**
  - Parent A cannot read parent B's child profile, story, version or audio object.
  - A parent can read a baseline story and its published audio but cannot modify either.
  - A parent can insert a pilot event but cannot read the events table.
  - Two concurrent claims never return the same job.
  - A version row whose document fails the schema is rejected on read with a validation error.
- **Verification:** Migrations apply cleanly to an empty local database, and the row-level-security tests pass against it.

### U5. Auth, invites, consent, child profiles

- **Goal:** Invited parents sign in, accept consent and manage child profiles.
- **Requirements:** R1–R4, R26, R29; KTD9.
- **Dependencies:** U4.
- **Files:** `scripts/invite-parent.ts`, `src/app/(auth)/`, `src/app/(parent)/profiles/`, `src/ui/parent/consent/`, `src/ui/parent/profiles/`, `src/ui/strings/en.ts`, `tests/integration/consent.test.ts`, `tests/e2e/onboarding.spec.ts`.
- **Approach:**
  1. Operator script invites by email; sign-up is disabled in Supabase config.
  2. Magic-link sign-in; a consent screen names Anthropic, ElevenLabs and Google and blocks the app until accepted.
  3. Child profile form with only nickname, age band (3–6) and preferences.
  4. All UI strings come from a strings module (R26).
- **Test scenarios:**
  - An uninvited email cannot create an account.
  - A signed-in parent without consent is redirected to consent from every parent page.
  - The profile form offers no birthdate, photo or location field, and rejects an age band outside 3–6.
  - A parent with two profiles can switch between them and sees only each profile's stories.
- **Verification:** An invited test parent completes sign-in, consent and profile creation end to end.

### U6. AI interface and Anthropic adapter

- **Goal:** Provider-independent story generation and safety review with one working adapter (workplan D7).
- **Requirements:** R6, R11, R27, R29, R30, R31; KTD3, KTD4.
- **Dependencies:** U3.
- **Files:** `src/interfaces/story-generator.ts`, `src/interfaces/content-reviewer.ts`, `src/interfaces/errors.ts`, `src/infrastructure/llm/anthropic/generator.ts`, `src/infrastructure/llm/anthropic/reviewer.ts`, `src/infrastructure/llm/prompts/`, `tests/contract/story-generator.contract.ts`, `tests/contract/anthropic.test.ts`, `tests/contract/fixtures/`.
- **Approach:**
  1. Ports take domain inputs (shape, language, age band, world, characters, preferences, content rules, optional note, icon list) and return a validated story document or a typed error.
  2. The adapter builds prompts per shape and language, requests structured output matching the schema, and validates the response with Zod before returning.
  3. The reviewer returns a structured verdict (pass, or fail with reasons) against content rules and age band.
  4. Errors map to retryable provider failure, validation failure or business failure (R31).
  5. Only fields listed in R29 enter prompts.
- **Test scenarios:**
  - The contract suite passes for the Anthropic adapter using recorded fixtures for each shape in English and Hebrew.
  - A fixture response with a missing slot returns a validation failure, not a partial document.
  - A timeout or 5xx from the provider returns a retryable provider failure.
  - The prompt payload for a profile contains the nickname and age band and no other profile fields.
  - A reviewer fixture flagging a scary element returns a fail verdict with reasons.
- **Verification:** Contract tests pass offline; an opt-in live smoke script generates one story per shape.

### U7. Job table runner and generation job

- **Goal:** Generate stories asynchronously with retries, without a job framework (workplan D8).
- **Requirements:** R11, R18, R31; F1; KTD4, KTD5.
- **Dependencies:** U4, U6.
- **Files:** `src/application/jobs/runner.ts`, `src/application/jobs/generate-version.ts`, `src/app/api/jobs/run/route.ts`, `supabase/migrations/*_job_sweep_cron.sql`, `tests/integration/generate-version.test.ts`, `tests/unit/jobs/runner.test.ts`.
- **Approach:**
  1. Enqueue on story submit or regenerate; trigger the runner route via `after()`; the cron sweep calls the same route with a shared secret, with the route URL and secret held in Supabase Vault rather than in the migration.
  2. The runner claims one job, dispatches by kind (two kinds only), records attempts and errors, and schedules a retry with backoff for retryable failures.
  3. The generation job runs KTD4's pipeline and moves the version to `InReview` or `Failed`.
- **Test scenarios:**
  - A generated story that passes rules and review lands in `InReview`.
  - A rule failure triggers exactly one automatic regeneration with the failure as a note; a second failure lands in `Failed` with the reasons. Covers AE3.
  - A retryable provider failure is retried until max attempts and then marks the version `Failed` with a retryable error the parent can retry.
  - A job left claimed by a crashed run is reclaimed after its lease expires.
  - The runner route rejects calls without the shared secret.
- **Verification:** Submitting a story in the local environment reaches `InReview` with fixture providers, and failures are visible and retryable.

### U8. Parent story creation and review UI

- **Goal:** Parents create, review, edit, regenerate, approve, discard and remove stories (workplan D9, D10).
- **Requirements:** R5, R12–R14, R17, R18, R36, R37; F1, F2, F4; AE1, AE7.
- **Dependencies:** U5, U7.
- **Files:** `src/application/story-service.ts`, `src/ui/parent/story-form/`, `src/ui/parent/review/`, `src/ui/parent/status/`, `src/app/(parent)/stories/`, `tests/integration/story-service.test.ts`, `tests/e2e/create-review-approve.spec.ts`.
- **Approach:**
  1. Story form with shape picker (Linear, 1, 2, 3) and language.
  2. Status view that shows generation and narration progress and failures with retry.
  3. Review view by segment: shared scenes once, pick-bound scenes and endings side by side, prompt options with icons, and a text path preview for any path.
  4. Edit text per slot (re-run rule checks on save), regenerate with note, discard, approve, and the Quick approve fake door (R36).
  5. Editing an approved or published story creates a new draft version (R14).
  6. Emit review events (time in review, edits, regenerations, discards, quick-approve taps, approval) through the pilot event port.
- **Test scenarios:**
  - An edit that introduces a pick mention into the shared middle is rejected with the rule message.
  - Editing an ending of a published story creates version 2 while version 1 stays published. Covers AE1.
  - Quick approve records an event, shows the explanation, and leaves the version in review. Covers AE7.
  - Removing a published story hides it from the child library.
  - A failed generation shows its reason and a working retry.
- **Verification:** A test parent completes F1 and F2 up to approval in the browser against fixture providers.

### U9. Narration adapters, narration jobs, publishing

- **Goal:** Approved versions get audio per slot from the configured provider or uploads, then publish (workplan D12).
- **Requirements:** R15, R16, R19–R21, R25, R30, R31; AE2; KTD6, KTD8.
- **Dependencies:** U7.
- **Files:** `src/interfaces/narration-synthesizer.ts`, `src/infrastructure/tts/elevenlabs/`, `src/infrastructure/tts/google/`, `src/infrastructure/tts/voice-config.ts`, `src/application/narration/narrate-clip.ts`, `src/application/narration/publish.ts`, `src/ui/parent/upload-recording/`, `tests/contract/narration-synthesizer.contract.ts`, `tests/integration/narration.test.ts`.
- **Approach:**
  1. Land the two adapters and their contract suite first, so U12's benchmark can start before narration jobs and publishing exist; voice config maps language to provider, voice and settings.
  2. On approval, enqueue one `narrate_clip` job per slot; each stores its MP3 at the per-version path and records its duration.
  3. Uploads replace or fill a slot's narration source.
  4. When the last slot has audio, write the manifest and set the story's published version (R16).
- **Test scenarios:**
  - Both adapters pass the contract suite with recorded fixtures for English and Hebrew.
  - A TTS failure on one slot leaves the version unpublished and shows that slot as failed; retrying or uploading for that slot publishes it. Covers AE2.
  - Changing the voice config for Hebrew changes the adapter used without touching story code.
  - The published manifest lists every slot with its audio path and duration, and paths never change after publishing.
  - Publishing version 2 switches the published pointer only after all its audio exists. Covers AE1.
- **Verification:** An approved fixture story publishes with real audio files in local storage.

### U10. Child mode and player

- **Goal:** A child plays published stories alone in a full-screen web mode (workplan D14, D15, D16).
- **Requirements:** R22–R25, R32, R33, R37; F3; AE4–AE6, AE8, AE10; KTD7, KTD8.
- **Dependencies:** U8, U9.
- **Files:** `src/application/child-library.ts`, `src/ui/child/library/`, `src/ui/child/player/`, `src/ui/child/parent-gate/`, `src/app/(child)/`, `public/manifest.webmanifest`, `public/icons/`, `tests/unit/player/*.test.ts`, `tests/e2e/child-play.spec.ts`.
- **Approach:**
  1. `ChildLibrary` returns published versions and signed audio URLs for one child profile (KTD7).
  2. Child mode enters full-screen and shows a picture grid; the web manifest allows adding to the home screen, with no service worker.
  3. The player is a small state machine: picks → path slots → choice prompt → ending, reusing one audio element.
  4. The choice UI shows two large icon buttons after the prompt; with no tap, the prompt repeats once and the buttons wait (R33).
  5. Interrupted playback resumes at the start of the current slot with the same picks, requesting fresh signed URLs when the old ones have expired.
  6. Emit play, completion, replay, pick, choice, time-to-choose and unanswered-prompt events.
- **Test scenarios:**
  - Shape 3 with picks A2, B1 and choice 2 plays opening, A2, B1, middle, ending 2. Covers AE4.
  - A Linear story plays 3 segments with no prompts. Covers AE8.
  - No tap after the choice prompt repeats it once and records an unanswered prompt. Covers AE10.
  - Leaving child mode requires the parent gate; a child's single tap or short press does not exit. Covers AE6.
  - Resuming after an interruption restarts the current scene with the same picks. Covers AE5.
  - Resuming after the signed URLs have expired fetches new ones and plays without an error.
  - The library for child profile X never shows child profile Y's stories or unpublished versions.
  - Replaying a story and choosing a different ending records a different-path replay.
- **Verification:** In a phone-sized browser, a published fixture story plays end to end from a single tap without adult help.

### U11. Pilot events, baseline stories, family tags, metrics

- **Goal:** The operator can publish baseline stories, tag families and read metrics per demand question.
- **Requirements:** R34, R35, R37–R39; F5; AE9; KTD11.
- **Dependencies:** U8, U10.
- **Files:** `src/application/pilot/events.ts`, `src/application/pilot/baseline.ts`, `src/application/pilot/metrics.ts`, `supabase/migrations/*_pilot_metrics_views.sql`, `src/ui/operator/baseline/`, `src/ui/operator/families/`, `src/ui/operator/metrics/`, `src/ui/parent/baseline-library/`, `tests/integration/pilot-metrics.test.ts`.
- **Approach:**
  1. The operator enters a baseline story's text into the Linear or a branching shape, narrates it by TTS or upload, and publishes it through the same lifecycle.
  2. Parents browse baseline stories and add them to a child's library.
  3. Operator pages tag families (existing device user; language cohort).
  4. SQL views compute metrics per demand question (R39) split by cohort and tag, with CSV export.
- **Test scenarios:**
  - A baseline story added to a child's library plays like any story and counts as baseline in metrics. Covers AE9.
  - The baseline catalog includes at least one English story before invites are sent (a check on the operator page).
  - Branching metrics compare Linear with branching plays and count different-path replays.
  - Events contain no story text fields.
  - Untagged families still appear in all metrics under "untagged".
- **Verification:** With seeded events, the metrics page and CSV answer each of the four demand questions per cohort.

### U12. Narration benchmark tool

- **Goal:** Run the English and Hebrew narration benchmark with children before main pilot recruitment, and set the voice config from it (workplan D6, D13, D22).
- **Requirements:** R21, R40; F5; KTD6.
- **Dependencies:** U4 (ratings storage) and U9's TTS adapters; not U9's narration jobs or publishing.
- **Files:** `evaluation/benchmark/scripts/en.json`, `evaluation/benchmark/scripts/he.json`, `scripts/generate-benchmark-audio.ts`, `src/ui/operator/benchmark/`, `supabase/migrations/*_benchmark.sql`, `docs/research/narration-benchmark.md`, `tests/integration/benchmark.test.ts`.
- **Approach:**
  1. Benchmark scripts are short child-story passages covering names, dialogue, questions and choice prompts, in both languages.
  2. A script renders each passage with each provider and candidate voice.
  3. A session page plays clips in shuffled order with provider names hidden, and records ratings for the five R40 criteria plus observer notes on whether the child followed.
  4. Results export feeds a decision recorded in `docs/research/narration-benchmark.md` and the voice config.
- **Test scenarios:**
  - Generating benchmark audio produces one clip per passage, provider and voice.
  - The session page never shows provider names, and clip order differs between sessions.
  - Saved ratings include all five criteria, and the export groups them by language, provider and voice.
- **Verification:** A dry-run session produces an export; the documented decision sets the voice config for both languages.

### U13. Evaluation suite

- **Goal:** Judge changes consistently rather than subjectively (workplan D18, D23).
- **Requirements:** R7–R11, R27; Success Criteria; KTD12.
- **Dependencies:** U7.
- **Files:** `evaluation/cases/*.json`, `scripts/run-eval.ts`, `docs/EVALUATION.md`, `tests/unit/eval/scoring.test.ts`.
- **Approach:**
  1. Cases cover every shape in English and Hebrew, hero and non-hero picks, strict content rules, and provider-failure fixtures.
  2. The runner generates through the real pipeline, scores rule-check pass rate, pick-neutrality, reviewer verdicts and word budgets, and writes a report.
  3. Starting thresholds: 100% of accepted stories pass rule checks and pick-neutrality; at least 90% of cases pass on the first generation; zero content-rule violations in a manual spot check of accepted stories. The Product Owner may adjust these in `docs/EVALUATION.md`.
- **Test scenarios:**
  - Scoring marks a fixture with a pick mention in the middle as a pick-neutrality failure.
  - The report separates English and Hebrew results.
- **Verification:** A live run produces a report against the thresholds; the regression method is documented.

### U14. Failure hardening, deployment, pilot readiness

- **Goal:** The pilot build is deployed, failure handling is verified, and docs are current (workplan D20–D25).
- **Requirements:** R18, R31; Success Criteria; F5.
- **Dependencies:** U10, U11, U13.
- **Files:** `docs/RUNBOOK.md`, `docs/ARCHITECTURE.md`, `docs/MVP_SCOPE.md`, `tests/e2e/failure-paths.spec.ts`, `README.md`.
- **Approach:**
  1. End-to-end failure scenarios for malformed LLM output, LLM outage, TTS failure, interrupted playback and invalid state transitions.
  2. Deploy to Vercel with a Supabase project; set secrets through environment variables only; enable the cron sweep.
  3. The runbook covers inviting parents, publishing baseline stories, running the benchmark, retrying stuck jobs, and exporting metrics; known limitations are listed.
- **Test scenarios:**
  - A malformed LLM response ends in `Failed` with a retry and no partial draft.
  - An LLM outage during generation recovers when the provider returns and the sweep retries.
  - A TTS outage during narration leaves the story unpublished and recoverable.
  - An illegal transition request (approving a published version) returns a business error and changes nothing.
- **Verification:** The deployed build passes the end-to-end suite against fixture providers and one live smoke story per language.

---

## Phased Delivery

- **Week 1:** U1, U2, U3, U4, U6. Exit gate: the Builder can implement features without inventing architecture or product behavior.
- **Week 2:** U5, U7, U8, U9, and U12's tooling; the child benchmark sessions run as soon as U12 is ready. Exit gate: a parent can create, review, approve and play a real generated story.
- **Week 3:** U10, U11, U13; main pilot recruitment starts only after the benchmark decision (R40). Exit gate: child mode works independently and regressions are detectable.
- **Week 4:** U14 and fixes only. Exit gate: pilot-ready build for a small number of families.

---

## Risks & Dependencies

| Risk | Mitigation |
|---|---|
| Hebrew narration is not good enough for 3–6-year-olds | U12 runs before recruitment; uploaded recordings for a small Linear and Shape 1–2 set are the fallback |
| Hebrew story quality from the LLM is weak | U13 reports Hebrew separately; the port allows a second provider without domain changes |
| Pick-local stories feel incoherent to children | Evaluated in U13 and observed in the pilot; changing pick scope is a product decision |
| iOS stops consecutive audio after the first clip | KTD8's single reused audio element, verified on a real iPhone in U10 |
| Israeli novelty inflates pilot signals | R39's per-question metrics, baseline stories and the English cohort; Pilot Market vs Product Market framing |
| Supabase free-tier pausing or Vercel limits during the pilot | Paid starter tier; one provider call per job |
| Children's data sent to providers | R29 field limits, consent naming providers (R2), no third-party analytics (KTD11) |

## System-Wide Impact

- **Privacy:** story inputs go to Anthropic; story text goes to ElevenLabs or Google; nothing else leaves Supabase. The consent screen must stay in sync with the provider list whenever the voice config changes providers.
- **Future child device:** R25's per-version files and manifest and R32's child-scoped access path are the two seams the device will use; neither implies building device features now.

---

## Verification Contract

U2 establishes these commands; they do not exist yet.

| Command | Proves | When |
|---|---|---|
| `npm run check` | Format, lint (including KTD1 import boundaries), type-check, unit and contract tests with fixtures | Every unit |
| `npm run test:integration` | Row-level security, repositories, jobs, narration, pilot metrics against local Supabase | Units touching persistence or jobs |
| `npm run test:e2e` | Parent flows, child play and failure paths in Playwright with fixture providers | U5, U8, U10, U14 |
| `npm run eval` | Live generation quality against `docs/EVALUATION.md` thresholds | U13, and before pilot release |

---

## Definition of Done

- Every unit's verification holds and its test scenarios exist as tests.
- `npm run check`, `npm run test:integration` and `npm run test:e2e` pass; `npm run eval` meets the thresholds before pilot release.
- No domain or application file imports a framework or provider SDK.
- `docs/` reflects every contract change made during implementation.
- No dependency outside KTD15 was added without approval.
- Code from abandoned approaches is removed, not left in the diff.
- The repository is runnable and testable at the end of each unit.
