# Audio Stories decision record

This record captures current owner decisions from the Foundation kickoff and PR review. Unresolved behavior is listed separately in the PRD. The full D1 draft remains subject to owner approval.

## DEC-001 — Initial audience

Status: owner-confirmed.

The MVP audience is ages 1–5. The long-term product audience will be revisited later. This does not create a requirement for age-specific assistance modes.

Source: [owner clarification](https://github.com/avivworks/audio-stories/pull/1#discussion_r4092344308).

## DEC-002 — Initial interactive story set

Status: interactive stories and parent generation flow owner-confirmed; option count and branch structure pending.

The initial MVP uses two interactive stories generated through the parent flow. The kickoff specification uses three choice points per story. Available continuations and their audio are prepared before child listening. TTS is the intended narration path; manual recording is the fallback if suitable Hebrew TTS cannot be found.

Not decided: options per point, branch reconnection, total audio segments/endings, or the software controls. See PRD Q2–Q3 and the Lunii research reference for the evidence required before proposing these details.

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

## DEC-005 — Parent-assisted software testing

Status: owner-confirmed in the Foundation conversation on 2026-09-24.

There is no physical child-adapted interface in the current MVP. A parent operates the computer during child listening and interaction testing. Independent child computer use is not an MVP requirement.

The presence of parent assistance is expected in this setup and is not a useful measure of future physical-interface independence. Do not use it to make later physical-interface decisions. The original physical-product goal remains distinct from what this software-only test can validate. No hardware development is added.

Source: owner clarification that a young child will not operate the computer and that parent assistance in this setup is not comparable to using a child-adapted physical box.

## DEC-006 — Research gate for story choice effects and limits

Status: owner-confirmed research assignment; narrative design decision remains open.

Use Lunii as the reference for the timing of preliminary and in-story choices. Researchers must establish whether preliminary choices change only the setting or substantive story content, and provide data on bounded in-story structures. The owner excludes uncontrolled branches upon branches and indefinitely extending stories. Exact topology and limits are not selected.

The owner will decide after receiving evidence. See the [research brief](research/story-choice-research-brief.md) for deliverables and Definition of Done. The existing two-story scope and parent generation flow remain unchanged. This entry assigns the research topic; it does not claim research execution or completion.

Source: owner instruction in the Foundation conversation to leave these points open for research agents to provide decision inputs.

## Decision process

The owner approves changes to scope, architecture, data model, acceptance criteria and material dependencies. Product/Architecture prepares concrete proposals and evidence. Agents execute routine work within an approved delivery without repeated product approval. Open details in PRD Q2–Q4 are not automatically approved by their inclusion in a draft.
