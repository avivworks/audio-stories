# Product Requirements

Source: `docs/archive/audio_story_mvp_workplan_v6.docx` (v6), refined by `docs/plans/2026-09-28-1318-feat-audio-story-mvp-plan.md`. The plan's Product Contract is the detailed requirement set (R1–R40); this file states the product itself.

## Product objective

Validate the core experience of an international product:

1. A parent defines the child, world, characters and preferences.
2. The system generates a structured story.
3. The parent reviews and approves it.
4. Audio is generated.
5. The child independently plays approved content through a simple, device-like experience.

English is the primary product language. Hebrew is required for local MVP validation, but Hebrew-specific work stays lightweight and must not drive the architecture.

## Permanent product boundaries

These are not deferred features; they are outside the product concept unless the strategy is explicitly changed:

- No real-time AI story generation while the child is listening.
- No open-ended child-facing conversational AI.
- No unrestricted child-to-model interaction.
- AI operates behind the parent-controlled content layer; the child consumes approved, bounded experiences.

## Who it is for

- **Parent:** creates child profiles and stories, reviews, edits, approves and removes stories.
- **Child, aged about 3–6 (pre-reader):** plays approved stories alone and makes simple picture-based choices.

## The story experience

- Stories use fixed shapes: one linear control shape and three branching shapes with up to two upfront picks and one mid-story choice (plan R7).
- Every reachable path is generated, approved and narrated before the child can hear it.
- Choices are narrated and shown as two large icons from a built-in set.

## Language strategy

- International market first; English is the reference path for product design, story quality, provider evaluation and scale.
- The system must generate Hebrew story text so the product can be tested with children in Israel.
- Hebrew narration is a validation requirement, not a localization program. If Hebrew TTS is not good enough without substantial tuning, a small set of manually recorded Hebrew stories is an accepted fallback.
- No Hebrew-specific workaround may compromise the English-first, provider-agnostic architecture.

## Pilot market vs product market

The pilot runs in Israel because families can be recruited and observed there. The product is international. A lack of local competitors is not evidence of global differentiation, and pilot conclusions must hold in the English cohort before they inform international positioning. See the plan's "Pilot Market vs Product Market" section.

## Long-term direction (not MVP)

A dedicated, offline, screen-free child device. The MVP runs on a phone or tablet in the browser and keeps its data model compatible with that direction without building it.
