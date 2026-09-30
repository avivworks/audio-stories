# MVP Run-Readiness Plan

**Date:** 2026-09-29
**Goal:** go from "built and tested on fixtures" to "real parents and children using the MVP".
**Source of truth:** the MVP plan (`docs/plans/2026-09-28-1318-feat-audio-story-mvp-plan.md`) and the decisions made while building it. Where older repository material (the 2026-09-24 status, PR #1) disagrees, the MVP plan wins.

## 1. Where we are

The MVP is **fully built and tested, but has never run against a real AI model or voice provider**. Every test so far used canned stories and silent audio.

| Area | State |
| --- | --- |
| Parent web app | Built. Invite-only sign-in, consent, child profiles, story creation (4 story shapes, English or Hebrew), review with path preview, per-part edits, rewrite with a note, discard, approve, narration status with retry and MP3 upload, remove from library. |
| Child mode (stand-in for the box) | Built. Full-screen browser mode on the parent's phone or tablet: picture-card library, the story plays, and picks and choices are two big picture buttons. A lock button with hold plus a sum exits to the parent side. No reading needed. |
| Operator console | Built. Baseline (ready-made) stories, family tags, pilot metrics with CSV export, narration benchmark sessions. |
| Story pipeline | Built. Generate, rule checks, AI safety review, one automatic rewrite; per-part narration jobs; publishing. |
| Safety and security | Built and reviewed. Row-level security, a lifecycle guard in the database, parent approval as the final gate. |
| Tests | Passing: 113 unit/contract, 82 integration, 25 end-to-end (all on fixtures). |
| Docs | `RUNBOOK.md` (deploy and operate), `EVALUATION.md`, `narration-benchmark.md`. |
| Deployment | Not deployed. No Supabase cloud project, no Vercel project. |
| Real providers | Not connected. No API keys yet. |

**Against the workplan's delivery list:** D5, D7–D12, D14–D16, D19–D21 are built. D17 (independent QA), D18/D23 (evaluation run live), D6/D13/D22 (narration decisions), D24 (docs current) and D25 (pilot build) remain. The **Week 2 exit gate** ("a parent can create, approve and play a real generated story") is **not yet met**, because nothing has run on a real model.

### Is there a UI?

- **Parent platform: yes**, a responsive web app that works on desktop and phone. It is functional, not polished: plain styling, English only. A Hebrew parent UI is out of scope by plan decision D-07.
- **Children's UI (instead of the box): yes.** Child mode runs in the browser on the parent's device, designed for pre-readers: picture cards, narrated prompts, two large picture buttons, a parent gate. Nothing is needed from the physical box for the MVP (plan decision D-06).
- **Known UI gap:** a story card in the child library shows one icon (taken from the story), with no title or cover art. That is fine for one or two stories, but harder to tell apart with many. See Decision 5.

## 2. LLM provider and model

Two independent researchers compared Anthropic, OpenAI, Google and others against the full research brief. The Research Lead then synthesized their findings and verified the decisive facts: [docs/research/llm-selection/synthesis.md](../research/llm-selection/synthesis.md), with both reports alongside it.

**Recommendation: Anthropic.**
- **Claude Opus 5.5 (`claude-opus-5-5`) writes the stories.** It is #1 on human-judged creative writing, provisionally.
- **Claude Sonnet 5.5 (`claude-sonnet-5-5`) does the safety review.** It is half the price and faster.
- **Set effort explicitly on both.**

Both researchers reached this conclusion independently. The code's current default, `claude-opus-5`, is now a legacy model: it costs 20% more and ranks lower.

- **Challenger:** OpenAI GPT-6.1 Sol. Same price as Sonnet 5.5, strong structured output, weaker creative-writing evidence, and released today. Worth a real second adapter, which doubles as production failover.
- **Excluded for now:** Google Gemini. Its quality per dollar is excellent, but its API terms prohibit services "directed towards or likely to be accessed by" under-18s (verified). It comes back only if a lawyer clears it.
- **Cost:** about $0.10–0.25 per story. It does not drive the decision.
- **Not settled by public evidence:** quality for ages 3–6 when read aloud, Hebrew quality for any provider, first-draft pass rates on our rules, real job times, and over-refusal. The **bake-off** (synthesis section 4) settles these, with parents rating by *listening* and native speakers rating the Hebrew.

## 3. What is missing

### Needs you (accounts, people, content)

| # | Item | Why |
| --- | --- | --- |
| Y1 | Anthropic Console account, API key, **spend limit** (for example $50/month) | Story writing and review |
| Y2 | ElevenLabs account and API key | Narration (English, and Hebrew candidate) |
| Y3 | Google Cloud project with Text-to-Speech enabled, service-account JSON | Second narration candidate (plan decision D-10) |
| Y4 | Supabase cloud project (paid tier; free projects pause) | Database, auth, audio storage |
| Y5 | Vercel project | Hosting |
| Y6 | Email sending for invites (custom SMTP, for example Resend or Postmark) | Supabase's built-in email is not for real users |
| Y7 | App address: a domain, or the Vercel URL to start | Invite links, and `APP_URL` |
| Y8 | 2–4 children (ages 3–6) plus a parent for the narration benchmark sessions | Picks the voice per language |
| Y9 | A native Hebrew speaker (ideally a parent) to blind-rank Hebrew stories | Hebrew quality check |
| Y10 | 1–2 friendly families for a dry run, then the pilot families | Real use |
| Y11 | Legal and privacy review: provider terms for a children's product (Anthropic minors guidance, OpenAI under-13 rule, Google under-18 clause), data minimization, retention, COPPA / GDPR-K / Israeli privacy law | Required before real families |
| Y12 | Ask Anthropic for zero data retention (Opus 5.5 and Sonnet 5.5 are eligible) | Reduces child-data exposure |
| Y13 | Raters for the bake-off: 5–8 parents or educators (English, listening), 3 native Hebrew speakers including an early-childhood educator | Quality decision |

### Needs engineering (Claude)

| # | Item | Size |
| --- | --- | --- |
| E1 | ✅ **Model configuration:** `STORY_WRITER_MODEL` / `STORY_REVIEWER_MODEL` as `provider:model[:effort]`, explicit effort on each call, new defaults, `.env.example` and runbook updated | Small |
| E2 | ✅ **Time safety:** each call is cut off at the job's deadline (15 s before the route limit), with a 120 s client timeout and 1 SDK retry as backstop; when too little time is left for the automatic rewrite, the job is handed back and re-run with a fresh budget; claim window shortened to 30 s | Small |
| E3 | ✅ **Call logging:** for every model call, record model served, stop reason, refusal category, tokens and seconds, so the live run produces evidence | Small |
| E4 | ✅ **Live smoke test update:** `npm run test:live` checks the chosen models accept the exact request shape (structured output, fallback beta, effort) | Small |
| E5 | ✅ **Bake-off harness** (`npm run bakeoff`): runs the brief set (30 scenarios × 2 languages × 3 samples) through the real pipeline per configuration, checks reviewers on seeded cases, reports rule, refusal, timing and cost metrics, and writes blind rating packets. See `docs/EVALUATION.md` | Medium |
| E5b | **Audio for listening tests:** narrate the top stories per blind label with the chosen voices, for parents to rate by ear. Needs the TTS keys and the narration benchmark's voice choice | Small |
| E6 | ✅ **Seeded safety set:** about 15 bad and 15 benign-but-tense stories (both languages) for the reviewer check | Small |
| E7 | ✅ **Docs:** rewrite `docs/STATUS.md` to the real state; fix the runbook's stale "10-minute lease" (now 5); record decisions in `docs/DECISIONS.md` | Small |
| E8 | Child library card polish, only if Decision 5 says so | Small |
| E9 | ✅ **OpenAI adapter** (GPT-6.1 Sol) behind the existing ports: bake-off challenger and production failover | 1–3 days |

### Needs independent QA

| # | Item |
| --- | --- |
| Q1 | An independent QA pass on the deployed build against the acceptance scenarios (workplan section 6: QA must be separate from the builder's own tests), on a real phone or tablet, in both languages |

## 4. Decisions

Decided 2026-09-29 (recorded in `docs/DECISIONS.md`):

| # | Decision | Outcome |
| --- | --- | --- |
| 1 | Starting LLM configuration | Anthropic: Opus 5.5 writes (medium), Sonnet 5.5 reviews (low). Confirmed or changed by the bake-off (T-17) |
| 1b | OpenAI adapter | Build now, as the bake-off challenger and failover (T-18) |
| 2 | PR #1 | Closed as superseded; research notes kept in `docs/research/story-choice/` (D-14) |
| 3 | Independent QA | A separate QA agent with a written checklist; you spot-check on a real device (D-15) |
| 5 | Child library cards | Icon-only for the pilot; revisit after the dry run (D-16) |

Still open:

| # | Decision | Recommendation |
| --- | --- | --- |
| 4 | Hebrew narration fallback | If no Hebrew voice passes the benchmark, use your own recordings for a small Hebrew set (plan R20); decide who records |
| 6 | Pilot size and start date | Dry run with 1–2 families first, then the planned cohort |

## 5. Sequence

Each phase ends with a clear "done when". Phases 1 and 2 can overlap once keys exist.

**Phase 0 — Prepare (Claude, no keys needed).** E1, E2, E3, E4, E6, E7.
Done when: all suites pass, and the new settings are documented.

**Phase 1 — First real run, locally (needs Y1, Y2).**

1. `npm run test:live` against the chosen models.
2. Create and play one English and one Hebrew story end to end in the local app. **This closes the Week 2 gate.**
3. Bake-off (E5, E6, then E9 when ready), following synthesis section 4: Opus 5.5 at medium and high, Sonnet 5.5 at high, GPT-6.1 Sol, and Opus 5 as the baseline.
4. Blind rating: parents listen (English), native speakers read and listen (Hebrew) (Y9, Y13).

Done when: Decision 1 is confirmed against the synthesis pass bars.

**Phase 2 — Narration benchmark (needs Y2, Y3, Y8).** Follow `docs/research/narration-benchmark.md`: generate clips, run blind listening sessions with the children, set `NARRATION_VOICE_EN` / `NARRATION_VOICE_HE`, record the decision.
Done when: the voice per language is chosen, or the Hebrew recording fallback is triggered (Decision 4).

**Phase 3 — Evaluation (needs Y1).** Run `npm run eval` with the chosen models and check it against the thresholds in `docs/EVALUATION.md`.
Done when: the thresholds pass, or failures are fixed and re-run.

**Phase 4 — Deploy (needs Y4–Y7).** Follow `docs/RUNBOOK.md`: Supabase project and migrations, auth settings and email templates, SMTP, Vercel environment variables (including the model settings and `APP_URL`), Vault secrets for the job sweep, operator invite, at least one English baseline story.
Done when: an invited test parent completes the whole flow on the live site from a phone.

**Phase 5 — Independent QA (Q1, Decision 3).** Run the acceptance scenarios on the live build; fix blockers; re-test.
Done when: no open blocker.

**Phase 6 — Dry run, then pilot (Y10).** 1–2 friendly families for a week, then review the metrics, fix issues, and invite the pilot cohort.
Done when: families use it without developer help (the workplan's final exit gate).

## 6. Risks

- **Job time:** worst case (a rewrite plus two reviews) is tight even with the recommended models; E2 makes it fail cleanly instead of timing out.
- **Hebrew quality:** unknown until a native speaker reviews real output. A second provider is the fallback, at 1–3 days of work.
- **Safety classifier refusals** on benign children's content: unknown; E3 makes them visible.
- **Hebrew narration without vowel marks** may mispronounce words; the benchmark checks this, and uploaded recordings are the fallback.
- **New models:** Sonnet 5.5 is one day old, so there is little field data yet.
