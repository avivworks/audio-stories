# Audio Stories MVP scope

Status: D1 draft. Read with [PRD.md](PRD.md), [DECISIONS.md](DECISIONS.md), and the [approved Workplan v5](reference/audio_story_mvp_workplan_v5.docx).

## Confirmed product scope

- Software-first experience for an international product, with English as the primary commercial language.
- Ages 1–5, with assistance expectations still to be specified.
- An initial set of two interactive stories; advance-recorded options. Three choice points per story is the communicated working interpretation of the owner's wording.
- Parent-controlled content and approval before child access.
- Bounded, prepared child choices; no live AI generation during listening.
- Hebrew story text and practical narration for local testing; disproportionate Hebrew-specific engineering is excluded.

## Capabilities retained from the workplan

- Create or select a child profile.
- Define a world, characters, preferences and content rules.
- Generate structured stories through a provider-agnostic LLM layer.
- Parent review, editing, regeneration and approval.
- Audio preparation through a provider-agnostic narration layer.
- Child selection and playback of approved content through a simple device-like software interface.

The owner confirmation about two stories is not treated as authorization to remove these capabilities. The relationship between the initial story set and the parent preparation flow is an explicit open decision in PRD Q1.

## Kill List

These items remain outside the MVP under Workplan section 4:

- Final physical hardware, firmware, Bluetooth, manufacturing and industrial design.
- Payments, subscriptions and marketplace.
- Production-scale analytics, monitoring and infrastructure.
- Large content libraries or broad multilingual localization.
- Advanced parental controls beyond the core flow.
- Child speech input, wake words and voice commands.

Permanent product boundaries also exclude real-time story generation during listening, open-ended child-facing conversational AI, and unrestricted child-to-model interaction. These are not merely postponed MVP features.

## Current authorized phase: Foundation only

| Delivery | Required output / completion |
| --- | --- |
| D1 Product contract | Approved PRD, boundaries, scope, Kill List and parent/child journeys. |
| D2 Domain contract | Approved data model and versioned story schema, including examples and validation behavior. |
| D3 Architecture contract | Committed module boundaries, dependency rules, provider interfaces, error model and repository structure. |
| D4 Research setup | Committed research template, evidence requirements, reuse checklist, proven-product/test-case capture and selective multi-model workflow. |
| D5 Technical skeleton | Local boot, CI or equivalent automated checks, persistence baseline and migrations established. |
| D6 Narration research started | English baseline and lightweight Hebrew benchmark tracks started under section 13. |

Foundation exit gate: Builder can implement features without inventing architecture or product behavior.

This documentation change does not start story generation, child playback, branching implementation, provider adapters or other feature development. It does not choose a framework, database, AI provider, hosting provider, or new dependency.
