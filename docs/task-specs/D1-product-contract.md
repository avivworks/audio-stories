# D1 product contract

Status: drafting and owner review; not completed.

## Purpose

Make the existing product intent explicit before domain contracts, architecture and feature implementation depend on it.

## Inputs

- [Approved Workplan v5](../reference/audio_story_mvp_workplan_v5.docx).
- [Owner decisions](../DECISIONS.md).
- [PRD draft](../PRD.md) and [scope draft](../MVP_SCOPE.md).

## Deliverable

PRD, permanent boundaries, MVP scope, Kill List, parent and child journeys, and traceable owner decision records. Documents are in English for the project's primary commercial language; owner discussions may be in Hebrew.

## Definition of Done

The owner approves the product contract and critical end-to-end flow ambiguities are resolved. A Builder can understand intended behavior without inventing product decisions. Draft documents or a passing documentation check alone do not complete D1.

## Responsibilities and handoff

- Product/Architecture prepares the draft, checks it against the workplan, and proposes concrete options for unresolved behavior.
- Owner decides only unresolved product boundaries and behavior, then approves the final contract.
- Research Agents investigate bounded questions with sources where evidence is needed. Proven products and reusable patterns are checked before custom development recommendations.
- Story-choice effects and finite branching are assigned to the [story choice research brief](../research/story-choice-research-brief.md). They remain open until evidence is supplied and the owner decides; do not ask the owner to select a topology in advance of that research.
- Claude Code or another Builder receives this task and repository references; it must not assume access to the conversation. No feature code is part of this task.
- Independent Reviewer checks fidelity and ambiguity. This author's own consistency checks are not an independent review.
- Independent QA later turns approved behavior into acceptance scenarios; Builder tests do not substitute for QA.

## Verification for this documentation delivery

- Check that permanent boundaries and exclusions match the workplan.
- Check that confirmed owner decisions are captured without turning interpretations into approvals.
- Check that links resolve and the change contains documentation only.
- Preserve unresolved details as explicit decision points.
- Keep the source workplan intact and do not merge the draft as if D1 were approved.

## Progress visibility

The branch and draft pull request expose the actual work. Status is drafting, awaiting owner decision, under independent review, or approved, based on evidence. A chat response that says work will continue does not mean a background agent is running. Any independently dispatched agent work must be explicitly identified.
