# Decisions

This file records approved product and operating decisions only.

Unresolved questions belong in task specs, research briefs, or status notes until explicitly decided.

## D-001 — International-first product

**Status:** Approved

English is the primary product and commercial language.

Hebrew support is required for local MVP validation, but Hebrew-specific optimization must remain lightweight and must not drive the architecture.

## D-002 — No real-time story generation during listening

**Status:** Approved and permanent product boundary

The product will not generate stories in real time while a child is listening.

## D-003 — No open-ended child-facing conversational AI

**Status:** Approved and permanent product boundary

The product will not expose a child to open-ended conversational AI or unrestricted child-to-model interaction.

## D-004 — Parent approval is a hard content boundary

**Status:** Approved

Generated content must be reviewed or approved through the parent-controlled flow before it becomes child-accessible.

## D-005 — Software-first MVP

**Status:** Approved

The four-week MVP validates the software experience.

Final physical hardware, firmware, Bluetooth, manufacturing, and industrial design are outside MVP scope.

## D-006 — Provider-agnostic architecture

**Status:** Approved

LLM, TTS, persistence, and other external capabilities must be accessed through explicit interfaces and adapters where practical.

Domain and business logic must not depend directly on a single provider SDK.

## D-007 — Structured story data first

**Status:** Approved

Generated stories are represented as structured data first.

Prose and audio are derived outputs.

## D-008 — Hebrew narration is a validation problem, not a localization program

**Status:** Approved

The Hebrew MVP must be usable for meaningful local child testing.

If AI TTS quality in Hebrew is insufficient without disproportionate tuning, a limited manually recorded Hebrew story set is an acceptable MVP fallback.

## D-009 — Reuse before invent

**Status:** Approved

Research must investigate proven products, adjacent patterns, APIs, SDKs, managed services, and reusable components before recommending custom development.

Build-from-scratch requires explicit justification.

## D-010 — GitHub repository is the sole source of truth

**Status:** Approved

The repository is authoritative for:

- Product scope.
- Architecture.
- Decisions.
- Code.
- Tests.
- Project status.

Conversation history, uploaded documents, model memory, and local notes are not authoritative unless reflected in the repository.

## D-011 — Human approval at decision boundaries

**Status:** Approved

Routine execution inside an approved delivery does not require repeated Product Owner approval.

Explicit approval is required for material changes to scope, architecture, acceptance criteria, dependencies, irreversible data operations, credentials, production deployment, or other high-impact changes.

## D-012 — Independent Builder, Reviewer, and QA roles

**Status:** Approved

Builder internal tests do not replace independent review or QA.

Reviewer and QA roles remain distinct from implementation.

## D-013 — Claude Code is the current default Builder

**Status:** Approved operating choice, not an architectural dependency

Claude Code is the current default Builder while it remains effective.

The Builder role must remain replaceable.

## D-014 — Selective multi-model research

**Status:** Approved

Use one researcher by default for narrow questions.

Use parallel independent research only for high-impact, uncertain, fast-changing, conflicting, safety-sensitive, or costly-to-reverse decisions.
