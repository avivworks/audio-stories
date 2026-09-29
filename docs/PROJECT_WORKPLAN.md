# Audio Stories — MVP Workplan

**Status:** Approved operating baseline  
**Target:** Usable software-first MVP in four weeks  
**Primary market language:** English  
**Local validation language:** Hebrew  
**Repository policy:** This repository is the sole source of truth for approved product scope, architecture, decisions, implementation, tests, and project status.

## 1. Product objective

Build a software-first MVP that validates the core product experience for an international product:

1. A parent defines the child, story world, characters, preferences, and content rules.
2. The system generates a structured story.
3. The parent reviews and approves the story.
4. Approved content is converted to audio.
5. The child can independently play approved content through a simple device-like experience.

English is the primary commercial and product language. Hebrew is required for local MVP validation, but Hebrew-specific optimization must remain lightweight and must not drive the architecture.

## 2. Permanent product boundaries

These are not deferred features. They are outside the intended product concept unless product strategy is explicitly changed later:

- No real-time AI story generation while the child is listening.
- No open-ended child-facing conversational AI.
- No unrestricted child-to-model interaction.
- AI operates behind the parent-controlled content layer.
- The child consumes approved, bounded experiences only.

## 3. MVP scope

The MVP includes:

- Parent creates or selects a child profile.
- Parent defines a story world, characters, preferences, and content rules.
- System generates a structured story through a provider-agnostic LLM layer.
- Parent can review, edit, regenerate, and approve the story.
- Approved story is converted to audio through a provider-agnostic TTS layer.
- Child can select and play approved stories through a simplified device-like interface.
- Story structure may support bounded pre-generated choices or branches if required for the core experience.
- The MVP must be usable in Hebrew for local testing while preserving English as the primary product language.
- Hebrew support should prioritize story text generation and practical narration feasibility without committing the project to extensive Hebrew-specific engineering.

## 4. MVP exclusions

The MVP does not include:

- Final physical hardware.
- Firmware.
- Bluetooth.
- Manufacturing.
- Industrial design.
- Payments.
- Subscriptions.
- Marketplace.
- Production-scale analytics.
- Large content library.
- Broad multilingual localization beyond English-first support and lightweight Hebrew MVP support.
- Production-scale monitoring and infrastructure.
- Advanced parental controls beyond what is required for the core flow.
- Child speech input.
- Wake word.
- Voice commands.

## 5. Architecture principles

- Model-agnostic from day one.
- Product logic must not depend directly on OpenAI, Anthropic, Google, or any other single provider.
- External AI capabilities are accessed through explicit provider interfaces and adapters.
- Git is the source of truth for code.
- Repository documentation is the source of truth for product scope, architecture, and decisions.
- Agents communicate primarily through versioned artifacts: specs, issues or tasks, diffs, test results, review reports, and decision records.
- Generated stories are structured data first; prose and audio are derived outputs.
- Parent approval is a hard boundary before generated content becomes child-accessible.
- Testing, evaluation, and failure handling are designed with the architecture, not added later.
- New features must fit existing module boundaries.
- Architecture must not grow through ad-hoc cross-module dependencies.
- Language strategy must not leak into core domain logic.
- Language, prompt, pronunciation, and narration behavior should be configurable at the content or provider layer.
- English remains the default product path.
- Hebrew remains a lightweight MVP validation path.

## 6. Agent operating model

### Product Owner

Primary responsibility:

- Own final product direction.
- Own prioritization.
- Own product trade-offs.
- Approve material changes.
- Approve or adjust delivery boundaries when a real decision is required.

Definition of Done:

- Decision points are explicit and recorded.
- Routine execution proceeds without requiring continuous Product Owner involvement.

### Product & Architecture Partner

Primary responsibility:

- Maintain project state and continuity.
- Propose the next step.
- Frame product and architecture questions.
- Define delivery boundaries and acceptance criteria.
- Synthesize research.
- Protect approved scope and architecture.
- Never autonomously redefine product direction or prioritization.

Typical outputs:

- Session plans.
- Status and next-step synthesis.
- PRD updates.
- Architecture decisions.
- Task specifications.
- Acceptance criteria.
- Decision records.

Definition of Done:

- Product Owner can enter a session without remembering full project state.
- Current state is reconstructed from the repository.
- Only real decision points are surfaced.
- Builder can execute without guessing product intent.

### Research Lead

Primary responsibility:

- Own research questions.
- Decide whether one or several model researchers are required.

Required output:

- Research brief.
- Evidence table.
- Proven-market references.
- Reusable components and services.
- Candidate test cases.
- Disagreement map.
- Recommendation-neutral synthesis.
- Open risks.

Definition of Done:

- Existing market solutions and adjacent proven patterns have been checked.
- Reuse or integration opportunities are documented.
- Relevant real-world test cases are proposed.
- Any build-from-scratch recommendation is justified.

### Model Researchers

Primary responsibility:

- Independently investigate assigned sub-questions.
- Use multiple models only when the decision justifies it.

Required output:

- Findings with sources.
- Assumptions.
- Uncertainties.
- Proven products and patterns.
- Available APIs, SDKs, and services.
- Relevant test cases.

Definition of Done:

- Evidence is sufficient for synthesis.
- Existing solutions are checked before custom development is proposed.
- Unsupported claims are flagged.

### Builder Agent

Primary responsibility:

- Implement one scoped delivery at a time inside the approved architecture.

Required output:

- Code.
- Internal automated tests.
- Updated technical documentation.
- Concise implementation note.

Definition of Done:

- Acceptance criteria pass.
- Internal tests pass.
- No unapproved architectural deviation.
- Repository remains clean and runnable.

### Reviewer Agent

Primary responsibility:

- Review implementation against architecture, specification, maintainability, security, and edge cases.

Required output:

- Structured review.
- Blockers.
- Non-blockers.
- Architectural observations.

Definition of Done:

- No unresolved blocker remains before merge.

### QA / Evaluation Agent

Primary responsibility:

- Independently validate product behavior rather than duplicating Builder tests.

Required output:

- End-to-end results.
- Regression findings.
- Evaluation outcomes.
- Reproducible bug reports.

Definition of Done:

- Acceptance scenarios pass, or failures are returned to Builder with reproducible evidence.

### Testing separation

Builder tests are internal engineering tests such as unit, integration, contract, schema, and adapter checks.

They do not replace QA.

QA and Evaluation independently validate implemented behavior against product acceptance scenarios and end-to-end flows.

## 7. Research strategy

Use multiple models selectively. The goal is diversity of evidence and independent challenge, not duplication.

### Single-researcher mode

Use for narrow factual or implementation questions with clear documentation.

### Parallel-research mode

Use for:

- High-impact decisions.
- Rapidly changing technology.
- Conflicting vendor claims.
- Safety and content questions.
- Choices that are costly to reverse.

Parallel researchers should work independently before reading one another's findings when possible.

The Research Lead produces one synthesis covering:

- Agreements.
- Disagreements.
- Evidence quality.
- Unknowns.
- Decision inputs required by Product and Architecture.

No provider is permanently designated as the best researcher.

## 8. Reuse before invent

The default assumption is that the product should compose proven capabilities, services, and interaction patterns before inventing new technology.

Research must:

- Start with evidence of what already works in market.
- Include adjacent categories when they solve the same underlying problem.
- List proven references.
- List reusable components.
- Extract test cases.
- Identify integration opportunities.
- Identify gaps.
- Only then describe custom development required.

For every important product behavior, research should look for real-world examples that can be converted into candidate acceptance criteria or evaluation scenarios.

A build-from-scratch recommendation is valid only after the research package shows why existing solutions are insufficient.

Every candidate solution should be categorized as one of:

- Reuse directly.
- Adapt or integrate.
- Emulate as a product pattern.
- Build from scratch.

## 9. Decision and research gates

Research is delivery-driven rather than time-driven.

A research question is complete only when:

- Relevant proven market solutions and adjacent patterns have been checked.
- Reuse and integration opportunities are documented.
- Applicable real-world test cases have been extracted.
- Alternatives and key risks are compared.
- Unresolved questions are identified.
- A decision-ready synthesis is produced.

### Core product flow

Required delivery:

- Parent journey.
- Child journey.
- Permanent product boundaries.
- MVP flow.
- Kill List.

Ready when:

- Every step has an owner or system action.
- No critical flow is ambiguous.

### Story model

Required delivery:

- Entity model.
- Versioned story schema.
- Validation rules.
- Example valid payloads.
- Example invalid payloads.

Ready when:

- Builder can implement generation and persistence against a stable contract.

### LLM abstraction

Required delivery:

- Provider interface.
- Error contract.
- Configuration strategy.
- At least one working adapter.

Ready when:

- A second provider can be added without changing domain or business logic.

### Hebrew TTS / narration

Required delivery:

- Benchmark set.
- At least two viable providers or approaches tested where appropriate.
- Listening notes.
- Pronunciation-control findings.
- Failure cases.
- Next-step decision.

Ready when:

- We know whether the MVP can use AI narration acceptably and what constraints or mitigations are required.

### Content safety / parent control

Required delivery:

- Generation constraints.
- Validation approach.
- Parent approval state model.
- Rejected-content behavior.

Ready when:

- No generated content can reach the child without passing the defined flow.

### Child interaction model

Required delivery:

- Interaction map.
- Clickable or functional playback flow.
- Bounded choices if retained.

Ready when:

- A child can complete the intended flow without understanding the underlying AI.

### Persistence / deployment

Required delivery:

- Chosen storage.
- Authentication approach.
- Deployment approach.
- Schema ownership.
- Migration strategy.

Ready when:

- MVP can be deployed and state can evolve without ad-hoc database edits.

### Evaluation

Required delivery:

- Representative evaluation set.
- Acceptance thresholds.
- Regression execution method.

Ready when:

- A change can be judged consistently rather than subjectively.

## 10. Builder coding rules

These rules apply from the first commit.

Before coding, Builder must read:

- PRD.
- MVP scope.
- Architecture.
- Data model.
- Decisions.
- Assigned task specification.

Rules:

- Do not change product scope or architecture implicitly.
- If implementation requires deviation, stop that part and raise a documented architecture question.
- One task equals one bounded delivery with explicit acceptance criteria.
- Routine execution inside an approved delivery should not require repeated human approval.
- Human approval is required for material scope, architecture, acceptance-criteria, dependency, destructive data, credential, production, or other high-impact changes.
- Keep domain logic independent from framework, UI, and AI-provider SDKs.
- Use interfaces and adapters for LLM, TTS, persistence, and other external integrations.
- No direct provider SDK calls outside the relevant adapter or infrastructure module.
- No duplicated business rules.
- No catch-all utility dumping grounds.
- No oversized modules or components.
- Prefer explicit types, schemas, and contracts over loosely shaped objects.
- Validate every external response before it enters domain logic.
- Errors must distinguish retryable provider failure, validation failure, and product or business failure.
- Configuration and secrets must be environment-driven and never committed.
- Database and schema changes require versioned migrations from the first change.
- New behavior requires appropriate automated tests.
- Test observable contracts and important domain behavior, not only implementation internals.
- Run format, lint, type-check, internal tests, and build before declaring a delivery complete.
- Update technical documentation whenever implementation changes a documented contract.
- Do not perform unrelated opportunistic refactors inside a feature delivery.
- Leave the repository runnable and testable at the end of every completed delivery.

## 11. Repository structure

Target ownership structure:

```text
/docs
  PRD.md
  MVP_SCOPE.md
  ARCHITECTURE.md
  DATA_MODEL.md
  DECISIONS.md
  EVALUATION.md
  STATUS.md
  PROJECT_WORKPLAN.md
  /research
  /task-specs
/src
  /domain
  /application
  /interfaces
  /infrastructure
  /ui
  /schemas
/tests
  /unit
  /integration
  /contract
  /e2e
  /evaluation
/migrations
/scripts
README.md
.env.example
```

Exact framework folders may vary, but ownership boundaries must be explicit from the beginning.

## 12. Four-week delivery plan

### Week 1 — Foundation deliveries

- D1 — Product contract: PRD, permanent boundaries, MVP scope, Kill List, and end-to-end parent and child flows approved.
- D2 — Domain contract: data model and versioned story schema approved, including example payloads and validation behavior.
- D3 — Architecture contract: module boundaries, dependency rules, provider interfaces, error model, and repository structure committed.
- D4 — Research setup: research template, evidence requirements, reuse-before-invent checklist, proven-product and test-case capture, and multi-model research workflow committed.
- D5 — Technical skeleton: project boots locally, CI or equivalent checks run, persistence baseline and migrations are established.
- D6 — Narration research package started with two benchmark tracks:
  - English baseline for the intended market.
  - Lightweight Hebrew MVP benchmark focused on local test feasibility without disproportionate engineering.

Week 1 exit gate:

- Builder can implement features without inventing architecture or product behavior.

### Week 2 — Parent-to-approved-story delivery

- D7 — Working LLM provider abstraction with at least one adapter and contract tests.
- D8 — Structured story generation that validates model output before persistence.
- D9 — Parent flow for world, character, and preference input.
- D10 — Parent review, edit, regenerate, and approve flow.
- D11 — Story persistence with explicit lifecycle state.
- D12 — First TTS adapter plus audio storage and playback path.
- D13 — TTS research package completed or narrowed to a clearly defined unresolved experiment.

Week 2 exit gate:

- Parent can create, review, approve, and play a real generated story end to end.

### Week 3 — Child experience and independent evaluation

- D14 — Device-like child interface using approved content only.
- D15 — Story selection and reliable playback.
- D16 — Bounded pre-generated choices or branches if retained in the approved MVP interaction model.
- D17 — QA acceptance scenarios for the complete core flow.
- D18 — Evaluation set covering story structure, safety and content constraints, English baseline cases, lightweight Hebrew text cases, and provider failures.
- D19 — Reviewer pass on architecture drift, coupling, maintainability, and failure handling.

Week 3 exit gate:

- Child-facing flow works independently after parent approval.
- Core regressions can be detected systematically.

### Week 4 — Stabilization and pilot readiness

- D20 — Feature freeze: only blockers, reliability, clarity, and required polish are accepted.
- D21 — Failure handling verified for malformed LLM output, provider outage, TTS failure, interrupted flow, and invalid state.
- D22 — Narration review completed:
  - English baseline strategy documented for the international product.
  - Pragmatic Hebrew MVP path selected.
  - Manual recording of a limited Hebrew MVP story set is acceptable if Hebrew TTS is insufficient or too costly to tune.
- D23 — Internal automated tests, independent QA scenarios, and evaluation suite pass at agreed thresholds.
- D24 — Setup, deployment documentation, and known limitations are current.
- D25 — Pilot build ready for a small number of external parent and child users.

Final exit gate:

- A new parent can complete the core flow without developer explanation.
- A new AI or model provider can be added without rewriting product logic.

## 13. Language strategy

### International-first

English is the default language for:

- Product design.
- Story-quality evaluation.
- Provider evaluation.
- Future scale.

### Hebrew MVP validation

The system must support generating story text in Hebrew so the product can be tested with children in Israel.

Hebrew narration is a validation requirement, not a localization program.

Prefer the simplest solution that produces a credible child test.

If Hebrew TTS is not good enough without substantial tuning, manually recorded audio for a limited set of Hebrew MVP stories is an acceptable fallback.

No Hebrew-specific workaround may create a dependency that compromises the English-first, provider-agnostic architecture.

Success criterion:

- Hebrew is good enough for meaningful local child tests.
- English remains the reference path for the intended commercial product.

## 14. Voice and narration research track

Create two benchmarks:

1. English baseline representing intended international product quality.
2. Smaller Hebrew benchmark covering pronunciation and readability issues most likely to break local MVP testing.

Assess:

- Intelligibility.
- Pronunciation accuracy.
- Naturalness.
- Warmth.
- Pacing.
- Consistency.
- Controllability.

For English, test at least two viable narration approaches or providers.

For Hebrew, test the simplest viable path rather than deeply optimizing across many providers.

Pronunciation controls such as aliases, text normalization, niqqud, or provider dictionaries should be evaluated only if they materially improve quality at low implementation cost.

Document unacceptable failure classes and the effort required to correct them.

If Hebrew narration requires extensive provider-specific tuning, it must not delay the MVP.

Narration remains behind a replaceable TTS interface.

Future options remain open, including:

- Professional narrator voice packs.
- Licensed voice identities.
- Curated hybrid content.
- Improved language models.
- Additional localized narration strategies after product validation.

## 15. Agent autonomy

Agents may work autonomously inside an approved delivery.

No agent may autonomously change:

- Product boundaries.
- Architecture direction.
- Acceptance criteria.

Any such change must be raised as an explicit decision before implementation.

Human approval belongs at decision boundaries, not routine execution boundaries.

Routine actions that should not require repeated approval include:

- Editing repository files within an approved delivery.
- Running tests.
- Linting.
- Type-checking.
- Building.
- Reading diffs.
- Inspecting git status or history.

Human approval is required for:

- Product scope changes.
- Architecture changes.
- Acceptance-criteria changes.
- Material new dependencies.
- Destructive or irreversible data or schema operations.
- Credential or secret handling.
- Production deployment.
- Other high-impact actions.

Role boundaries remain explicit:

- Product and Architecture defines what, boundaries, and acceptance criteria.
- Builder decides how inside approved architecture.
- Reviewer independently challenges implementation.
- QA independently validates user-visible behavior.
- Failed review or QA returns to Builder with reproducible findings.
- Only product or architecture ambiguity escalates to the Product Owner.

Project-state tracking is delegated, not product authority.

The Product Owner may ask “what is next?” without maintaining continuous awareness of project state.

## 16. Session planning protocol

For every non-trivial session, the Product & Architecture Partner must first reconstruct status from the repository and present a concise session plan.

The plan must include:

- Where we are.
- Session goal.
- Boundaries.
- Decision points.
- Tool and model plan.
- Resource plan.
- Execution order.

Low-risk repository inspection may occur before the session plan.

Heavy agentic execution, parallel research, or broad tool use should not begin implicitly.

## 17. Multi-model allocation

Assume practical access to paid ChatGPT, Claude, and Gemini tooling.

Use the smallest set of tools that adds distinct value.

- ChatGPT project chat is the default control plane for product, architecture, project-state synthesis, delivery planning, specifications, acceptance criteria, and cross-agent synthesis.
- High-cost agentic modes are not the default for ordinary planning.
- Claude Code is the current default Builder while it remains effective.
- Builder role remains replaceable.
- Research uses one researcher by default for narrow questions.
- Parallel research is reserved for high-impact, uncertain, fast-changing, conflicting, or costly-to-reverse decisions.
- Reviewer independence matters more than provider loyalty.
- QA remains independent from Builder tests and Reviewer code review.
- Do not duplicate work across models unless independent comparison or validation is the purpose.
- When an external model is needed, Product and Architecture prepares a ready-to-run brief with context, task, constraints, expected output, and Definition of Done.
- Returned external-model artifacts are synthesized back into the repository rather than treated as separate sources of truth.

## 18. End-of-session closure

Every non-trivial session ends with:

- What was completed.
- Which source-of-truth artifacts changed.
- Unresolved decisions, risks, or blockers.
- Current delivery status.
- Recommended next step.

The repository, not chat history, carries the authoritative project state forward.
