# Audio Stories product requirements

Status: D1 draft for owner review. This document is not authorization to implement features.

## Purpose and sources

Audio Stories is a software-first MVP for an international audio-story product. The real parent interface on computer/phone controls content preparation and approval. It is separate from the child-facing experience. The MVP tests story and audio software with parent-operated playback controls; it does not simulate the physical child device or its interface. English is the primary commercial language. Hebrew supports local MVP testing without disproportionate localization work.

Source: [approved Workplan v5](reference/audio_story_mvp_workplan_v5.docx), especially sections 1–5 and 11–14, plus the owner confirmations recorded in [DECISIONS.md](DECISIONS.md). This draft consolidates those sources. Unresolved details below are not approved requirements.

## Audience and initial experience

The MVP targets ages 1–5. The long-term product age range will be revisited after the MVP. The software MVP is operated with parent assistance on the computer; children are not expected to operate the computer independently. This test setup cannot establish how independently children would use a future physical interface designed for them. Parent assistance is expected, not a measured product deficiency or an input for decisions about future physical-interface independence. See DEC-005.

The initial MVP has two interactive stories created through the parent generation flow. The specification uses three choice points per story, as stated in the kickoff discussion. Audio for the available continuations is prepared before listening. TTS is the intended narration path; manual recording is a fallback only if suitable Hebrew TTS cannot be found. The remaining branch questions concern options per point and whether continuations reconnect, not whether choices belong in the MVP. See DEC-002 and Q2 below.

Choices are part of the MVP. Follow Lunii as the interaction reference, distinguishing preliminary choices from in-story choices. Whether preliminary choices change only the setting or substantive narrative content remains an assigned research question. In-story behavior must have finite, bounded content; exact limits and structure remain open pending research and owner decision.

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
| 6 | Prepare the listening experience. | Generate audio after story approval through the TTS path. Use manual recording only as a fallback if suitable Hebrew TTS is unavailable. Prepare all available continuations before listening. |
| 7 | In the device integration flow, connect the child device to the parent computer/phone to synchronize new or edited stories. | Connection requires that no story is active. Synchronization does not overlap with child story use. Physical connection UI or hardware simulation is not part of this software MVP. |

Both initial stories go through the parent generation, review and approval flow. Editing is restricted to the parent for their child's stories. See DEC-004 for the confirmed synchronization boundary.

The parent interface is an actual product surface for computer/phone and remains separate from child playback. Software playback controls exist only to exercise content, choices and audio; do not copy physical controls or implement a device-connection simulation. Preserve the connection precondition (no active story) as a software contract for later device integration. Transport and hardware remain outside this phase. Whether a paused story counts as active remains a precise state-definition question, not an assumed exception.

## Child journey

| Step | Child action | Required boundary |
| --- | --- | --- |
| 1 | Start the software listening test with the parent operating the controls. | Only approved content is accessible; this is separate from the parent content-management interface and does not simulate physical controls. |
| 2 | Select a story from the initial set. | Two stories are prepared for the initial MVP experience. |
| 3 | Listen to the story. | No live AI generation or open conversation. |
| 4 | Choose at a story choice point. | Selection uses previously prepared, recorded and approved alternatives. |
| 5 | Listen to the selected continuation. | The choice must lead to its prepared continuation, without generating new content during playback. |
| 6 | Reach the story ending. | Ending, replay and interrupted-session behavior require explicit specification before implementation. |

In this software test, a parent operates the computer controls for the listening session. The child journey describes the story experience, not a requirement that the child manipulate a computer. The software controls still need a concrete proposal before implementation. Child speech input to the system, wake words and voice commands remain excluded; parent-mediated operation does not add a child-facing speech interface.

## Existing interaction reference

[Lunii research](research/lunii-interaction-reference.md) documents two official product patterns: choices before playback and choices during the story. The latter is the relevant reference for the agreed in-story choices. The sources demonstrate navigation and concrete story choices but do not establish a universal option count or branch-reconnection rule. Use documented patterns and inspect remaining evidence gaps before recommending a specific branch topology.

## Language and narration

English remains the reference path for commercial product quality. Hebrew story text is required for local testing. Under the owner's confirmed section 13 decision, research tests at least two viable English narration approaches/providers and a simple Hebrew path. TTS is the intended path; a limited manually recorded Hebrew story set is the fallback if suitable Hebrew TTS cannot be found. No provider is selected by this document.

## Traceable verification scenarios

These scenarios express the confirmed boundaries; they do not add quantitative thresholds or mark D1 complete.

| Scenario | Expected result | Basis |
| --- | --- | --- |
| Child attempts to access an unapproved story or continuation. | Content is not child-accessible. | Workplan sections 2 and 5. |
| Child selects a prepared alternative. | Its approved recorded continuation plays without live generation. | Owner confirmation; permanent boundaries. |
| Initial story set is inspected. | Two stories are created through the parent flow, with three choice points per story and audio prepared before listening. | DEC-002; kickoff specification uses three points per story. |
| Someone other than the parent attempts to edit their child's story. | Editing is not permitted. | DEC-004. |
| A connection to the parent computer/phone is requested while a story is active. | The connection precondition is not satisfied; connection for synchronization cannot start. | DEC-004 and DEC-007; verify the software contract without simulating physical UI. |
| The playback experience is not connected to the parent app. | New or edited stories are not synchronized. | DEC-004. |
| Product exposes child speech conversation. | This is outside the approved product boundary and MVP scope. | Workplan sections 2 and 4. |
| Local testing requires Hebrew. | Story text supports Hebrew; narration uses a practical path under section 13. | Workplan sections 12–13; DEC-003. |

Independent QA will derive executable acceptance scenarios from the approved contract. Builder tests do not replace that independent validation.

## Open decisions before dependent implementation

| ID | Precise missing detail | Why it matters |
| --- | --- | --- |
| Q2 | Do preliminary choices change setting only or narrative content, and what finite structure bounds in-story choices? | Assigned to the [story choice research brief](research/story-choice-research-brief.md). Researchers must supply observed examples and content-volume comparisons before the owner decides. No branch topology, preliminary-choice count or exact bound is approved here; uncontrolled recursive branching and indefinitely extending stories are excluded. |
| Q3 | What minimal software playback controls are needed to test listening and choices, separately from the real parent interface? | Prepare functional test controls, not a physical-device imitation. Independent child computer use and future physical-interface usability are not tested here. |
| Q4 | What happens when audio is incomplete, playback is interrupted, or no choice is made? How is an edited version approved and made ready? What states count as an active story, including pause? | Only the parent edits; connection for synchronization requires no active story. This precondition is settled. Readiness, revision approval and playback state details remain to specify; no hardware-connection UX is required in this MVP. |

These questions concern precise missing behavior, not whether interactive stories belong in the MVP. Product/Architecture should prepare concrete alternatives for each decision rather than reopen product discovery.

## D1 completion

D1 is complete when the owner approves the PRD, scope, Kill List and end-to-end journeys, and critical flow ambiguities are resolved. This draft has open questions and therefore does not satisfy that gate yet. D2–D6 remain separate Foundation deliveries; no feature implementation is authorized by publishing this draft.
