# Story choice research brief

Status: first public-source pass completed on 2026-09-24 by two independent agents. See the [synthesis](story-choice-synthesis.md). Full Definition of Done remains unmet: paired full-content listening and complete relevant Lunii topology have not been verified. Owner decision remains open.

## Purpose

Provide evidence for deciding how choices affect Audio Stories content, using Lunii and established adjacent patterns before proposing new design. Distinguish choices made before playback from choices encountered during a story. Begin with the [Lunii evidence note](lunii-interaction-reference.md), which does not establish the full narrative structure.

## Confirmed boundaries

- Initial content set: two stories; the kickoff specification uses three in-story choice points per story. This brief does not add a required number of preliminary choices.
- Follow existing Lunii interaction patterns as the reference: preliminary choices happen before playback; in-story choices happen during playback. Exact content effects remain undecided.
- Narrative scope must be finite and bounded. Avoid recursively multiplying branches and indefinitely extending stories. Exact limits and topology require a later owner decision.
- All accessible story continuations and audio are prepared and parent-approved before child listening. No live generation or open-ended child-facing AI.
- The parent generation/review flow remains in scope. The software test is parent-operated; assistance cannot predict independent use of a future physical interface.

## Research questions

1. For Lunii's preliminary choices, does changing one choice alter only names, location or descriptive setting, or does it change events, dialogue, objectives, sequence or ending? Compare actual alternative listening paths rather than infer this from marketing terms such as “create your story.”
2. For in-story choices, what consequences are observable? Do paths reconnect, select finite independent continuations, preserve state affecting later scenes, or use another documented structure? Do not assume a single rule across titles.
3. How do established products bound choice depth, alternatives, unique content, playback length and endings while preserving a meaningful consequence for a choice?
4. Which documented pattern could serve the approved two-story MVP without uncontrolled content growth? Separate reusable product patterns, available tools/components, integration opportunities and genuinely necessary custom work.

## Required evidence and deliverable

- Evidence table with product/title/version where available, age label, source URL, access date, inspection method and the exact behavior observed. Distinguish direct listening, documented walkthrough, official statement and inference.
- A paired comparison of preliminary choices: keep other choices fixed and show what changes in the resulting story. Report any access gap explicitly.
- At least one inspectable in-story example with a diagram or table of observed choices, continuations and endings. Mark uninspected paths as unknown; do not extrapolate a complete graph from an excerpt.
- Check relevant adjacent proven patterns and explain their applicability or mismatch. Do not substitute a generic interactive-fiction model for evidence about Lunii.
- For candidate structures, count distinct paths separately from unique scenes, audio assets and endings. Provide assumptions and bounded content-effort estimates for two stories with three in-story choice points. Compare maximum listening length and authoring/recording burden; estimates are not measured facts.
- List reusable tools/services if verified, integration gaps, and reasons custom development would still be needed. A lack of access is not proof that reuse is impossible.
- Synthesis: observed agreements, differences across titles, uncertainties, tradeoffs and explicit owner decision options. Any recommendation must cite its supporting evidence; researchers do not approve scope or architecture.
- Candidate tests drawn from the examples: choice changes the promised content, every reachable continuation terminates within a defined bound, replay remains coherent, and all accessible alternatives are approved and ready. These are proposed cases, not newly approved acceptance criteria.

## Definition of Done

The package supports an owner decision about preliminary-choice effects and bounded in-story behavior with traceable evidence, an explicit content-volume comparison, reuse findings and remaining uncertainties. If full playback access is unavailable, document which conclusions cannot be established and the smallest specific observation needed; do not claim the research is decision-ready solely from marketing pages.

## Roles and decision gate

Research Lead scopes assignments and determines whether independent model researchers are useful. Researchers collect evidence independently before synthesis when multiple models are used. Product/Architecture translates the synthesis into concrete options. The owner decides the behavior and limits; only then may the corresponding D2 story contract and feature task be finalized.

The Foundation lead dispatched the two assignments after the owner instructed the team to proceed. No purchases are authorized. Other independent Foundation work may continue. Do not ask the owner to choose a branching model before supplying the research package.
