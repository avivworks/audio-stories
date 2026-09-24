# Audio Stories MVP scope

Status: D1 draft. Read with [PRD.md](PRD.md), [DECISIONS.md](DECISIONS.md), and the [approved Workplan v5](reference/audio_story_mvp_workplan_v5.docx).

## Confirmed product scope

- Software-first experience for an international product, with English as the primary commercial language.
- Ages 1–5 for the MVP only; the long-term audience will be revisited later.
- Parent-assisted operation of the computer during the software MVP test. Independent child computer use is not required; assistance in this setup is not evidence about a future child-adapted physical interface.
- An initial set of two interactive stories created through the parent generation flow, with three choice points per story as specified in the kickoff discussion. Audio is prepared before listening; manual recording is a fallback if suitable Hebrew TTS is unavailable.
- Parent-controlled content and approval before child access.
- A real parent interface on computer/phone, separate from child playback. Minimal software playback controls support the test; they do not imitate a physical child-device interface.
- Only the parent can edit their child's story. Connecting the child device to the parent computer/phone for synchronization requires no active story. Preserve this software contract without implementing physical connection or device-interface simulation.
- Bounded, prepared child choices; no live AI generation during listening.
- Choice structure follows existing Lunii patterns as a research reference. The effects of preliminary choices and exact in-story structure remain open pending research. Content must be finite and bounded, without uncontrolled recursive branching or indefinitely extending stories; numerical limits are not yet selected.
- Hebrew story text and practical narration for local testing; disproportionate Hebrew-specific engineering is excluded.

## Capabilities retained from the workplan

- Create or select a child profile.
- Define a world, characters, preferences and content rules.
- Generate structured stories through a provider-agnostic LLM layer.
- Parent review, editing, regeneration and approval.
- Audio preparation through a provider-agnostic narration layer.
- Selection and playback of approved content in a software test surface, operated by the parent and separate from the real parent content-management interface.

The owner confirmed that both initial stories use the parent generation flow. DEC-007 explicitly clarifies the workplan's device-like wording: this MVP tests software and a real parent interface, not a simulation of the physical child interface. Physical hardware and connection transport remain out of scope.

## Kill List

These items remain outside the MVP under Workplan section 4:

- Final physical hardware, firmware, Bluetooth, manufacturing and industrial design.
- Simulation of the physical child interface or physical device connection on the computer (owner clarification, DEC-007).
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
