# Audio Stories product requirements

Status: D1 draft for owner review. This document is not authorization to implement features.

## Purpose and sources

Audio Stories is a software-first MVP for an international audio-story product. A parent controls content preparation and approval; a child experiences approved stories through a simple device-like interface with bounded choices. English is the primary commercial language. Hebrew supports local MVP testing without disproportionate localization work.

Source: [approved Workplan v5](reference/audio_story_mvp_workplan_v5.docx), especially sections 1–5 and 11–14, plus the owner confirmations recorded in [DECISIONS.md](DECISIONS.md). This draft consolidates those sources. Unresolved details below are not approved requirements.

## Audience and initial experience

The owner specified ages 1–5. The workplan targets independent child playback. The assistance expected at different ages has not yet been defined; this document does not assume a one-year-old can perform the same actions as a five-year-old.

The owner confirmed two initial stories, choices within the stories, and options recorded before listening. The working interpretation communicated in the conversation is three choice points per story. Option count and branch structure remain unspecified. See DEC-002 and Q2 below.

Choices are part of the MVP. A linear-only experience is not the current product baseline.

## Permanent boundaries

- No real-time AI story generation while a child is listening.
- No open-ended child-facing conversational AI or unrestricted child-to-model interaction.
- AI operates behind the parent-controlled content layer.
- Content must be parent-approved before it becomes child-accessible, including accessible alternative story continuations.

## Parent journey from the workplan

| Step | Parent action | System responsibility |
| --- | --- | --- |
| 1 | Create or select a child profile. | Retain the selected context for the preparation flow. |
| 2 | Define story world, characters, preferences and content rules. | Use the supplied context in story preparation. |
| 3 | Request a story. | Generate structured story data through a replaceable provider interface. |
| 4 | Review, edit or regenerate the story. | Present the content for review; prevent unapproved content from child access. |
| 5 | Approve the story. | Enforce the parent approval boundary. |
| 6 | Prepare the listening experience. | The workplan specifies audio generation after story approval; the owner requires the initial choice options to be recorded in advance. The precise preparation method is unresolved in Q1. |

The two-story initial content set does not silently remove the parent generation, review, editing or approval capabilities from the workplan. Their relationship to the first test must be resolved explicitly in Q1 before dependent implementation.

## Child journey

| Step | Child action | Required boundary |
| --- | --- | --- |
| 1 | Enter the device-like story experience. | Only approved content is accessible. |
| 2 | Select a story from the initial set. | Two stories are prepared for the initial MVP experience. |
| 3 | Listen to the story. | No live AI generation or open conversation. |
| 4 | Choose at a story choice point. | Selection uses previously prepared, recorded and approved alternatives. |
| 5 | Listen to the selected continuation. | The choice must lead to its prepared continuation, without generating new content during playback. |
| 6 | Reach the story ending. | Ending, replay and interrupted-session behavior require explicit specification before implementation. |

The choice input method has not been selected. Child speech input, wake words and voice commands remain excluded by the workplan.

## Language and narration

English remains the reference path for commercial product quality. Hebrew story text is required for local testing. Under the owner's confirmed section 13 decision, research tests at least two viable English narration approaches/providers and a simple Hebrew path. A limited manually recorded Hebrew story set is an allowed fallback. No provider or recording method is selected by this document.

## Traceable verification scenarios

These scenarios express the confirmed boundaries; they do not add quantitative thresholds or mark D1 complete.

| Scenario | Expected result | Basis |
| --- | --- | --- |
| Child attempts to access an unapproved story or continuation. | Content is not child-accessible. | Workplan sections 2 and 5. |
| Child selects a prepared alternative. | Its approved recorded continuation plays without live generation. | Owner confirmation; permanent boundaries. |
| Initial story set is inspected. | Two stories contain bounded choices and options prepared before listening. | DEC-002; three points per story remains the stated interpretation. |
| Product exposes child speech conversation. | This is outside the approved product boundary and MVP scope. | Workplan sections 2 and 4. |
| Local testing requires Hebrew. | Story text supports Hebrew; narration uses a practical path under section 13. | Workplan sections 12–13; DEC-003. |

Independent QA will derive executable acceptance scenarios from the approved contract. Builder tests do not replace that independent validation.

## Open decisions before dependent implementation

| ID | Precise missing detail | Why it matters |
| --- | --- | --- |
| Q1 | Are the two initial stories prepared manually as an early experience test, prepared through the planned parent generation flow, or delivered in explicitly staged milestones? Does “record in advance” prescribe human recording or only preparation timing? | Avoid silently removing the parent flow or prematurely implementing a TTS provider. Preserve existing scope until the owner resolves the relationship. |
| Q2 | Confirm three choice points per story, define options per point, and specify whether paths reconnect or remain separate. | Determines content volume and the D2 story contract. No binary branching or 27 endings is assumed. |
| Q3 | What assistance is expected for ages 1–5, and how does the child select an option in the software MVP? | Makes the independent-use goal testable without choosing physical hardware or adding speech input. |
| Q4 | What happens when approved content is edited, an alternative lacks ready audio, playback is interrupted, or the child makes no choice? | Defines valid approval/playback behavior and reproducible failure scenarios. No fallback behavior is invented here. |

These questions concern precise missing behavior, not whether interactive stories belong in the MVP. Product/Architecture should prepare concrete alternatives for each decision rather than reopen product discovery.

## D1 completion

D1 is complete when the owner approves the PRD, scope, Kill List and end-to-end journeys, and critical flow ambiguities are resolved. This draft has open questions and therefore does not satisfy that gate yet. D2–D6 remain separate Foundation deliveries; no feature implementation is authorized by publishing this draft.
