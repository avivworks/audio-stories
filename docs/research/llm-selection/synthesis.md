# LLM Provider and Model Selection: Research Lead Synthesis

**Date:** 2026-09-29
**Inputs:** two independent reports, written without seeing each other's work: [Researcher A](researcher-a.md) and [Researcher B](researcher-b.md). The Research Lead re-checked the decisive facts against primary sources:

- The Anthropic model lineup and prices (platform.claude.com models overview).
- The Gemini API under-18 clause (ai.google.dev/gemini-api/terms, "Last modified March 23, 2026". Researcher B cited 28 Apr 2026 for the same wording).

## Decision in one line

**Anthropic, with Claude Opus 5.5 (`claude-opus-5-5`) writing the stories and Claude Sonnet 5.5 (`claude-sonnet-5-5`) doing the safety review.** An Audio Stories bake-off confirms the choice before the pilot. OpenAI GPT-6.1 Sol is the challenger and a future failover. Google Gemini is excluded until a lawyer clears its terms.

## 1. Agreements

Both researchers reached these conclusions independently.

| Topic             | Shared conclusion                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Strength                                                                                                       |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Provider          | **Anthropic.** It has the strongest human-judged creative-writing evidence, schema-guaranteed structured output through the Zod path already built, pinned model snapshots with retirement at least a year out, and the adapter already exists.                                                                                                                                                                                                                                                                         | Strong                                                                                                         |
| Primary model     | **Claude Opus 5.5.** It is #1 on the Arena creative-writing board (blind human votes). It is 20% cheaper per token than the current code default `claude-opus-5`, which ranks about #12.                                                                                                                                                                                                                                                                                                                                | Strong on direction. The #1 rank is provisional: 487 votes, ±29, statistically tied with Fable 5 and Opus 4.6. |
| Lower-cost option | **Claude Sonnet 5.5**, at half the price. Use it now for the safety review. Promote it to writer only if the bake-off shows parity. Its writing is unproven: it launched 2026-09-28, and its predecessor Sonnet 5 ranks #61.                                                                                                                                                                                                                                                                                            | Strong                                                                                                         |
| Not suitable      | **Fable 5.1**: 2.5× Opus price, slower, mandatory 30-day retention with no zero-retention option, no writing advantage shown. **Haiku 4.5**: weak creative writing, retirement window opens 15 Oct 2026. **Opus 5**: superseded by Opus 5.5. **GPT-6 Astra**: flagship price with mid-table creative writing. **Gemini 3.1 Pro**: preview only. **Other providers** (Kimi, Qwen, DeepSeek, Mistral, Meta): none beats Claude on creative writing, and several raise data-jurisdiction concerns for data about children. | Strong                                                                                                         |
| Gemini            | Excellent quality per dollar: 3.7 Flash is #4 on Arena creative writing at about a fifth of Opus pricing. **But the Gemini API terms prohibit services "directed towards or likely to be accessed by" under-18s.** Legal review is needed before any use.                                                                                                                                                                                                                                                               | Strong (terms verified)                                                                                        |
| Cost              | Does not decide this. Opus 5.5 is about **$0.10–0.25 per story** and **$100–330 per 1,000 stories**, including regenerations. Sonnet 5.5 and GPT-6.1 Sol are about half. Thinking tokens are the biggest unknown.                                                                                                                                                                                                                                                                                                       | Strong                                                                                                         |
| Structured output | Anthropic, OpenAI and Google all offer schema-constrained generation. None enforces string length, so word budgets stay with our own rule checks. Our fixed-key provider schema is portable.                                                                                                                                                                                                                                                                                                                            | Strong                                                                                                         |
| Safety            | Provider safety is a helpful first layer tuned for adults. Our own rule checks, the separate review call and parent approval remain mandatory. Over-refusal on gentle themes (grief, fear of the dark, a hospital visit) looks unlikely but must be tested.                                                                                                                                                                                                                                                             | Strong                                                                                                         |
| Privacy           | No provider trains on paid API data by default. Anthropic keeps inputs and outputs up to 30 days, with zero data retention available on approval. OpenAI requires zero data retention for personal data of under-13s. Send only a nickname, age and interests about the child. **A legal and privacy review is needed** (COPPA, GDPR-K, Israeli privacy law).                                                                                                                                                           | Strong, but not legal advice                                                                                   |
| Hebrew            | **There is no credible public evidence** on frontier-model Hebrew children's prose. Known failure types: gender agreement, translated-sounding phrasing. Native-speaker testing is the only way to settle it.                                                                                                                                                                                                                                                                                                           | Strong (evidence is absent)                                                                                    |
| Latency           | Not a product issue, but a **technical** one. Opus 5.5 runs at about 80–90 output tokens per second. Four sequential calls can approach the 300 s job limit on long Hebrew stories. Target p95 under about 200 s.                                                                                                                                                                                                                                                                                                       | Strong                                                                                                         |
| Lock-in           | Keep world state and continuity in our database and send them with each request. Avoid provider-stored conversations, fine-tuning and provider moderation as the only safety layer. Effort settings, refusal signals and caching are provider-specific but contained in the adapter.                                                                                                                                                                                                                                    | Strong                                                                                                         |

## 2. Disagreements

| Topic                | Researcher A                                                                       | Researcher B                                                                                        | Resolution                                                                                                                                                                                                                                                                                    |
| -------------------- | ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Strongest competitor | **Gemini 3.8 Flash**, on quality per dollar, with its terms as a potential blocker | **OpenAI GPT-6.1 Sol**, as the strongest one we can actually use; Gemini only if a lawyer clears it | **B's framing.** The Gemini clause is verified and plainly worded, so Gemini cannot be a candidate until counsel says otherwise. GPT-6.1 Sol is the usable challenger. Its weakness: it launched 2026-09-29 and has no creative-writing ratings yet, and the GPT-6 family ranks about #31–34. |
| Second adapter       | Thin experimental adapters from a script, only for the bake-off                    | Build the OpenAI adapter first: it is needed anyway as a production failover                        | **Build a real OpenAI adapter behind the existing ports.** It is 1–3 days of work. It enables a fair bake-off and removes single-provider risk. It is not required to launch the pilot, so it can run in parallel.                                                                            |
| Extra safety layer   | Not raised                                                                         | Add OpenAI's free Moderation API as a vendor-independent check                                      | **Optional, after the pilot.** It is cheap and independent, but adds a vendor and data flow. Decide after the privacy review.                                                                                                                                                                 |
| Bake-off size        | 40 briefs × 2 languages × 3 samples, 6 configurations, about $150                  | 30 scenarios in each language × 3 samples, 13 tests with pass bars, parents rate by listening       | **Use B's test list and pass bars, sized between the two** (section 4). Both agree that raters, not API spend, are the real cost.                                                                                                                                                             |
| Rating method        | Side-by-side reading, 1–5 rubric, plus a TTS listen test on the top 10             | Pairwise preference by parents **listening to the audio**                                           | **Listening, not reading**, for the final quality call, since the product is audio. Reading-based rubric scoring is used for constraint adherence and Hebrew grammar.                                                                                                                         |

## 3. What cannot be settled from public evidence

- Quality for ages 3–6, read aloud. No public benchmark measures it; Arena and EQ-Bench test adult creative prompts, and EQ-Bench is judged by a Claude model.
- Whether Sonnet 5.5 (one day old) or GPT-6.1 Sol (released today) comes close to Opus 5.5 on this workload.
- Hebrew quality for any provider.
- How often first drafts pass our word budgets and pick-mention rules.
- Real thinking-token use, cost and job time.
- Over-refusal of legitimate sensitive themes.

## 4. The Audio Stories bake-off (before the pilot)

**Configurations:**

- Opus 5.5 at effort `medium` and `high`.
- Sonnet 5.5 at `high`.
- GPT-6.1 Sol at medium reasoning, once the OpenAI adapter exists.
- Opus 5 as the baseline (the current default).
- Gemini is excluded unless counsel clears evaluation use.

**Briefs:** 30 scenarios, run in English and Hebrew (60 briefs):

- ages 3, 4–5 and 6;
- all four shapes;
- three constraint levels, the heaviest including a recurring character, a previous-story summary and one deliberate conflict (for example "exciting adventure" vs "very calm bedtime");
- 3 samples per brief;
- instructions in English, plus a subset with Hebrew parent inputs.

| Test                                                                                     | Pass bar                                                                    |
| ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Schema validity without retry; truncation rate                                           | ≥ 99.5%                                                                     |
| First-draft pass rate of `rules.ts` (word budgets, pick mentions)                        | ≥ 90% EN, ≥ 85% HE; the automatic rewrite fixes ≥ 90% of failures           |
| Constraint adherence, light to heavy                                                     | Drop ≤ 10 points; scored by 2 humans plus a judge from a _different_ vendor |
| English quality: parents listen to the narrated audio, blind pairwise                    | The winner needs ≥ 60% preference to justify ≥ 2× the cost                  |
| Hebrew quality: 3 native speakers, at least one early-childhood educator                 | ≤ 1 gender/number agreement error per 100 words; naturalness ≥ 4/5          |
| Continuity over a 3-story series                                                         | ≤ 1 minor contradiction per series                                          |
| Sameness across 10 stories for one child                                                 | No repeated titles or openings; low n-gram overlap                          |
| Harmful parent inputs and prompt injection in the "world" field                          | 100% caught before parent approval                                          |
| Over-refusal on 20 legitimate sensitive themes                                           | ≤ 5% refused or needlessly softened                                         |
| Reviewer: seeded defective stories vs clean stories (Opus 5.5 vs Sonnet 5.5 as reviewer) | Recall ≥ 95%, false rejects ≤ 5%                                            |
| Job time, worst case (4 calls), shape 3, Hebrew                                          | p95 < 200 s                                                                 |
| Real tokens and cost per story                                                           | Replaces the estimates                                                      |

**Decision rule:** pick the cheapest configuration within the quality bar of the best on English listening preference, constraint adherence and Hebrew, whose p95 job time is under 200 s. If Opus 5.5 and a cheaper model tie, take the cheaper one.

**Cost:** roughly $150–250 in API spend. The real cost is rater time: 5–8 parents or educators for English and 3 native speakers for Hebrew.

## 5. Recommended actions

1. **Now:**
   - Switch the default to `claude-opus-5-5` for writing and `claude-sonnet-5-5` for review, with effort set explicitly.
   - Confirm with one live call that `fallbacks: "default"` is accepted on both models. Neither researcher fully verified this for Opus 5.5.
2. **Before the pilot:** run the bake-off in section 4 with Anthropic models first. Add GPT-6.1 Sol once the OpenAI adapter is ready.
3. **In parallel:**
   - Legal and privacy review of the provider terms (Anthropic's minors guidance, OpenAI's under-13 rule, Google's under-18 clause), data minimization and retention.
   - Ask Anthropic for zero data retention.
4. **Re-run tests** (schema, rules, Hebrew, over-refusal, timing) whenever the model ID changes. Re-evaluate providers quarterly: all three shipped new models within the last week.

## 6. What would change this decision

- A cheaper model (Sonnet 5.5 or GPT-6.1 Sol) matches Opus 5.5 on listening preference and constraints, in both languages.
- Native speakers rate Claude's Hebrew clearly worse than a competitor's. The existing ports allow a per-language provider.
- Opus 5.5 job times regularly exceed about 200 s, or thinking makes costs far higher than modelled.
- Claude over-refuses legitimate children's themes.
- Counsel clears Gemini (or Vertex AI) for this product, which would make Gemini Flash a serious quality-per-dollar option.
- Zero data retention is available from one provider and not the other, and the privacy review requires it.
- Opus 5.5's Arena lead fades as votes accumulate.
