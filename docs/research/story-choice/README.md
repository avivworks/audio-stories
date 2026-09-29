> **Imported from PR #1 (`docs/foundation-d1`), closed as superseded on 2026-09-29.** These notes are kept as research evidence only. Where they state product requirements or decisions (for example ages 1–5 or a child-device connection contract), the MVP plan (`docs/plans/2026-09-28-1318-feat-audio-story-mvp-plan.md`) and `docs/DECISIONS.md` take precedence.

# Foundation research workflow

Status: D4 process draft based on approved Workplan sections 6–8. This workflow does not approve new product requirements, architecture or dependencies.

Research starts with a bounded question and ends with evidence for an owner decision. The researcher must investigate existing products, adjacent patterns and reusable components before recommending custom development.

## Current package

- [Story-choice brief](story-choice-research-brief.md): scope, constraints and Definition of Done.
- [Initial Lunii evidence](lunii-interaction-reference.md): official-source findings and access limits.
- [Research synthesis](story-choice-synthesis.md): independent findings, content-volume comparison, reuse opportunities and remaining evidence gaps.
- [Targeted follow-up](story-choice-followup.md): new author evidence and remaining access constraints.
- [Parallel research handoff](parallel-research-handoff.md): self-contained Claude/Gemini assignments and how to return reports.
- Use the [research report template](research-report-template.md) for future evidence packages.

## Execution and synthesis

1. Product/Architecture states the decision to inform and existing approved constraints. Research Lead specifies questions, evidence needs and completion criteria.
2. Use one researcher for a narrow factual question. Use independent parallel researchers for consequential or uncertain choices, changing vendor claims, or costly-to-reverse decisions. Select different models when available and useful; several agents on the same model are not multi-model validation. No provider is permanently preferred.
3. Researchers first work independently. Each returns sources, inspected examples, reusable components, candidate tests, limitations and contradictory evidence. A source excerpt is not hands-on validation.
4. Research Lead compares findings, identifies agreements and disagreements, checks evidence quality and produces one synthesis. Keep the distinction between observed facts, vendor claims, inference and proposals.
5. Product/Architecture presents concrete options and tradeoffs. Owner decides scope, behavior, architecture or material dependencies. Record approved decisions in DECISIONS.md before dependent implementation.

An unavailable paid example is an evidence gap, not authorization to purchase or proof that a pattern does not exist. Describe the smallest further observation needed. Continue independent work without labeling the whole package complete.

## Evidence and reuse checklist

- [ ] Relevant working products and adjacent proven patterns checked.
- [ ] Primary sources linked with date, inspected version/title and inspection method where available.
- [ ] Actual examples distinguished from broad marketing claims.
- [ ] Contradictions, unavailable paths and uncertainty explicitly recorded.
- [ ] Reuse classified as direct reuse, adaptation/integration, product-pattern emulation or custom work.
- [ ] Existing APIs, SDKs, libraries or managed services checked where relevant; custom work justified against verified gaps.
- [ ] Candidate tests derived from examples, with traceable expected behavior and approval status.
- [ ] Scope/cost estimates state assumptions and distinguish estimates from measurements.
- [ ] Completion is assessed against the specific research brief, not time spent or number of pages.

## Handoff and review

Each result must identify what can be decided now, what cannot, and the next evidence needed. Researcher recommendations are not owner decisions. Candidate tests do not silently become acceptance criteria. Internal author checks do not substitute for independent review or product QA.
