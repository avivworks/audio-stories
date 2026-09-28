# MVP Scope

The authoritative requirement list is the Product Contract in `docs/plans/2026-09-28-1318-feat-audio-story-mvp-plan.md`. This file is the quick reference.

## In scope

- Invite-only parent accounts with a consent step that names the AI providers.
- Minimal child profiles: nickname, age band 3–6, preferences.
- Story creation from world, characters, preferences, content rules, language (English or Hebrew) and shape.
- Four fixed shapes: Linear (control), Shape 1, Shape 2, Shape 3.
- Structured generation through a provider-agnostic LLM layer, rule checks and a separate AI safety review.
- Parent review by segment, path preview, text edits, whole-story regeneration with a note, discard, approve.
- Narration per segment through a provider-agnostic TTS layer (ElevenLabs and Google Cloud TTS), or uploaded recordings.
- A simple full-screen child mode in the browser with a parent gate, streaming audio online.
- Pilot tools: baseline stories, "Quick approve" interest test, family tags, pilot event metrics, narration benchmark.

## Out of scope for the MVP

From the workplan:

- Final physical hardware, firmware, Bluetooth, manufacturing and industrial design.
- Payments, subscriptions, marketplace and production-scale analytics.
- Large content library or broad localization beyond English plus lightweight Hebrew.
- Production-scale monitoring and infrastructure.
- Advanced parental controls beyond the core flow.
- Child speech input, wake word or voice commands.

Added by the plan:

- Offline playback, local audio caching, device accounts and pairing.
- AI-generated images, model-designed story shapes, per-segment regeneration.
- Hebrew parent UI and RTL parent layout.
- A working "quick approve" that skips review.
- More than 2 options per choice or more than one mid-story choice.
- Exporting stories to Yoto or Tonies.

## Outside the initial pilot

- Haredi and Arab community segments.
- Balanced recruitment quotas for existing Yoto or Tonies owners (owners are tagged when found, never required).

## Known limitations

See `docs/RUNBOOK.md` → Known limitations.
