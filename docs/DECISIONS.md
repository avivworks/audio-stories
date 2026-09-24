# Audio Stories decision record

This record captures current owner decisions from the Foundation kickoff and PR review. Unresolved behavior is listed separately in the PRD. The full D1 draft remains subject to owner approval.

## DEC-001 — Initial audience

Status: owner-confirmed.

The MVP audience is ages 1–5. The long-term product audience will be revisited later. This does not create a requirement for age-specific assistance modes.

Source: [owner clarification](https://github.com/avivworks/audio-stories/pull/1#discussion_r4092344308).

## DEC-002 — Initial interactive story set

Status: interactive stories and parent generation flow owner-confirmed; option count and branch structure pending.

The initial MVP uses two interactive stories generated through the parent flow. The kickoff specification uses three choice points per story. Available continuations and their audio are prepared before child listening. TTS is the intended narration path; manual recording is the fallback if suitable Hebrew TTS cannot be found.

Not decided: options per point, branch reconnection, total audio segments/endings, or the software choice control. See PRD Q2–Q3 for the concrete questions and proposed branch behavior.

Source: kickoff conversation and [owner clarification of the parent flow and Hebrew fallback](https://github.com/avivworks/audio-stories/pull/1#discussion_r4092531886).

## DEC-003 — Narration research follows section 13

Status: owner-confirmed.

The workplan's section 8 narration row mentions two viable Hebrew providers, while section 13 calls for at least two English approaches/providers and a lightweight Hebrew path. The owner explicitly responded “חד משמעית סעיף 13”.

Section 13 governs narration research: at least two viable English approaches/providers; the simplest viable Hebrew path; manual recordings for a limited Hebrew story set are an acceptable fallback when Hebrew TTS would require disproportionate tuning. English remains the primary commercial path.

The source workplan is preserved unchanged; this record documents the clarification.

## DEC-004 — Parent editing and synchronization

Status: owner-confirmed in PR review.

Only the parent can edit their child's story. To synchronize new or edited stories, the child playback experience must be connected to the parent app. Synchronization cannot happen simultaneously with the child using the playback experience.

This defines required behavior for the software-first MVP. It does not select physical hardware, Bluetooth, firmware or a synchronization transport. Detailed revision approval, readiness and interrupted-synchronization behavior remain to be specified before implementation.

Source: [owner synchronization requirement](https://github.com/avivworks/audio-stories/pull/1#discussion_r4092574056).

## Decision process

The owner approves changes to scope, architecture, data model, acceptance criteria and material dependencies. Product/Architecture prepares concrete proposals and evidence. Agents execute routine work within an approved delivery without repeated product approval. Open details in PRD Q2–Q4 are not automatically approved by their inclusion in a draft.
