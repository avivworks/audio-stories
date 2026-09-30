# Audio Stories: LLM provider and model selection. Independent Researcher B

Research date: 29 September 2026. Sources were checked on this date. Every price is USD per 1M tokens unless stated.
Labels used below: **[Fact]** = stated in a primary or credible source. **[Inference]** = my judgment from the evidence.

Workload baseline, taken from the repository (read-only):

- The Anthropic adapter already exists. It uses `client.beta.messages.parse` with a Zod output format and server-side refusal fallbacks (`fallbacks: "default"`).
- The default model is `claude-opus-5` (`src/infrastructure/composition.ts`).
- The prompts are short: a system prompt of about 700 tokens plus a user prompt of about 300 to 500 tokens. The reviewer prompt contains the story JSON.
- Each path lasts 3 to 6 minutes. That is 330 to 660 words in English (110 wpm) and 270 to 540 words in Hebrew (90 wpm). Branching shapes hold up to 11 segments, so a shape-3 story contains roughly 1,200 to 1,800 words in total.
- A job can make up to 4 LLM calls, and it must finish inside a 300 s serverless function.

---

## A. Executive finding

1. **Best provider for the MVP: Anthropic.** The reasons, in order of weight:
   - It has the best public evidence on the dimension that matters most, which is story quality as judged by humans. On the arena.ai Creative Writing leaderboard (25 Sep 2026), Claude models hold #1, #2, #3, #5, #7 and #8. Claude Opus 5 leads EQ-Bench Creative Writing v3.
   - Its structured outputs are GA, use constrained decoding, and ship with a Zod helper that the code already uses.
   - Its published policy lets organizations build for minors if they add safeguards.
   - It commits to retirement dates of at least one year and gives at least 60 days' notice.
   - The adapter is already written for it.
2. **Best model: Claude Opus 5.5 (`claude-opus-5-5`, released 22 Sep 2026).**
   - It is #1 on arena.ai Creative Writing (1521 ± 29). The vote count is small (487), so it is statistically tied with Claude Fable 5 and Opus 4.6.
   - It is 20% cheaper per token than the current default `claude-opus-5`, which sits at #12–13 on the same board.
   - Anthropic says it "follows the writing rules you give it" more reliably. That is a vendor claim and has not been verified independently.
   - Estimated cost is about $0.08–0.25 per story attempt (generation plus review), or about $100–330 per 1,000 stories.
3. **Best lower-cost alternative: Claude Sonnet 5.5 (`claude-sonnet-5-5`).** It costs half as much as Opus 5.5 and works with the same adapter and schema path. It was released on 28 Sep 2026 and has **no independent creative-writing data yet**. Its predecessor Sonnet 5 ranks only #61 on arena Creative Writing, so it has to earn its place in our own bake-off. It is also the natural first candidate for the cheaper safety-review call.
4. **Strongest competitors:**
   - **OpenAI GPT-6.1 Sol** is the strongest competitor we could actually use. It has the same list price as Sonnet 5.5, mature strict structured outputs and a strong SDK. It launched today, and the GPT-6 generation ranks about #31–34 on arena Creative Writing.
   - **Google Gemini 3.x Flash** is the strongest competitor on quality per dollar: 3.7 Flash is #4 on arena Creative Writing at about 1/5 of Opus pricing. However, the **Gemini API Additional Terms bar use in any service "directed towards or likely to be accessed by individuals under the age of 18."** That is a potential blocker for a children's product and needs legal review before Gemini can be a primary provider.
5. **What public evidence cannot settle** (all four need our own bake-off):
   - Hebrew children's-story quality. There is essentially no public evidence for frontier models.
   - Adherence to our word budgets and pick-mention rules.
   - Read-aloud quality.
   - Whether the gap between Opus 5.5 and Sonnet 5.5 matters for stories for ages 3–6.

---

## B. Provider comparison

| Dimension                                  | Anthropic                                                                                                                                                                                                                                                                                                                                              | OpenAI                                                                                                                                                           | Google (Gemini API)                                                                                                                                                                                          |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Children's story quality (public evidence) | **Strongest.** Arena Creative Writing (human blind votes, 25 Sep 2026): Opus 5.5 #1, Fable 5 #2, Opus 4.6 #3, Opus 4.7 #5/#8. EQ-Bench CW v3 (LLM-judged): Opus 5 #1. Sonnet 5 is weak (#61).                                                                                                                                                          | Mid-pack. GPT-6 Astra-max #31, GPT-6 Sol-max #34, GPT-5.6 Sol-xhigh #14, GPT-6 Luna #99. GPT-6.1 Sol not yet rated.                                              | **Strong and cheap.** Gemini 3.7 Flash-high #4, 3-pro #6, 3.8 Flash-high #9, 3.1 Pro preview #10.                                                                                                            |
| Instruction following / controllability    | Vendor claims better rule-following on Opus 5.5; no neutral multi-constraint creative benchmark. `temperature`/`top_p` are **rejected** on 4.7+ models, so variety has to be steered by the prompt.                                                                                                                                                    | Strong general IF reputation; reasoning effort control. No children's-story IF evidence.                                                                         | Temperature is still available (per pricing/model docs; not verified per-model). No IF evidence specific to our task.                                                                                        |
| Structured output                          | GA constrained decoding via `output_config.format` + strict tools; Zod/Pydantic `parse()` helpers. Limits: no `minLength/maxLength/pattern`, no numeric bounds, `minItems` only 0/1, no recursion. The SDK moves unsupported constraints into descriptions and validates locally. First request adds ~500 ms for grammar compile; grammar cached 24 h. | Strict json_schema via constrained decoding; all fields `required`, `additionalProperties:false`; `zodTextFormat` + `responses.parse`; explicit `refusal` field. | JSON Schema subset (`minimum/maximum`, `minItems/maxItems` are supported); Zod/Pydantic support in GenAI SDKs; docs warn very large or deeply nested schemas "may be rejected" and advise validating anyway. |
| Safety mechanisms                          | Model-level safety + refusal stop reason; classifier categories on newer models are cyber/bio/reasoning-extraction (not likely to hit bedtime stories). Server-side refusal fallback (`fallbacks`). No standalone moderation endpoint. Published child-safety system prompt + guidelines for minors.                                                   | Model safety + **free Moderation API** (`omni-moderation`, including `sexual/minors`). Under-18 guidance.                                                        | Configurable safety settings per harm category (not re-verified this session). **Terms bar under-18-directed services.**                                                                                     |
| Over-restriction risk for kids' stories    | Low for gentle stories [Inference]. Still needs a test of legitimate "hard" themes such as grief, fear of the dark, a lost pet or a mild dragon.                                                                                                                                                                                                       | Low–medium [Inference]; same test.                                                                                                                               | Unknown; default filters can block benign fiction (from older-generation reports, not re-verified).                                                                                                          |
| Hebrew                                     | No public Hebrew benchmark from Anthropic (its multilingual table excludes Hebrew; Arabic is 97.2% of English on Sonnet 4.5).                                                                                                                                                                                                                          | No Hebrew entry in MMMLU.                                                                                                                                        | No Hebrew-specific public data found.                                                                                                                                                                        |
| Context / continuity                       | 1M context on Opus 5.5 / Sonnet 5.5; prompt caching (5 m / 1 h; cache read 0.05× on Opus 5.5, 0.1× on Sonnet). Far more than our needs.                                                                                                                                                                                                                | 1.05M context; cached input 0.05× on Sol.                                                                                                                        | 1M+ context; context caching; >200k surcharge on Pro.                                                                                                                                                        |
| DX / TypeScript                            | Official TS SDK with Zod helpers, typed errors, retries (default 2). Batch API 50% off. Models API for capability discovery.                                                                                                                                                                                                                           | Most mature ecosystem; Responses API; Batch/Flex 50% off; evals tooling.                                                                                         | GenAI JS SDK; Batch 50% off; frequent model churn (three Flash releases in ~3 months).                                                                                                                       |
| Versioning / deprecation                   | Every model ID is a pinned snapshot; retirement "not sooner than" dates about 1 year out (Opus 5.5: ≥22 Sep 2027); ≥60 days' notice.                                                                                                                                                                                                                   | GA models ≥6 months' notice; preview ~2 weeks. Rapid generation turnover (GPT-5 snapshots retire 11 Dec 2026). No GPT-6 dated snapshots listed.                  | Stable IDs plus `-latest` aliases; preview models get ~2 weeks' notice. **Gemini 3.1 Pro is still Preview.**                                                                                                 |
| Privacy (paid API)                         | Not used for training by default; inputs/outputs deleted within 30 days; ZDR by approval (not for "Covered Models" such as Fable). Batch is **not** ZDR-eligible (29-day retention).                                                                                                                                                                   | Not used for training by default; abuse logs up to 30 days; ZDR/Modified Abuse Monitoring by approval. **Under-13 personal data requires ZDR.**                  | Paid: not used for training, limited retention for abuse detection. **Free tier: data used to improve products; do not use.**                                                                                |
| Minors policy                              | Allowed with safeguards (Guidelines for organizations serving minors, 16 Mar 2026): moderation, monitoring, COPPA compliance, AI disclosure.                                                                                                                                                                                                           | Allowed with safeguards; ZDR required for under-13 personal data; audit rights.                                                                                  | **Prohibited** for services "directed towards or likely to be accessed by" under-18s (Gemini API Additional Terms, modified 28 Apr 2026).                                                                    |
| Price (primary candidate)                  | Opus 5.5 $4 / $20; Sonnet 5.5 $2 / $10                                                                                                                                                                                                                                                                                                                 | GPT-6.1 Sol $2 / $10; Astra $10 / $50                                                                                                                            | 3.8 Flash $0.75 / $3.75 (intro, doubles 1 Jan 2027); 3.1 Pro preview $2 / $12                                                                                                                                |

**Other providers checked:**

- **Kimi K3 (Moonshot):** EQ-Bench #2; arena CW #25.
- **Qwen 3.x (Alibaba):** tops the llm-stats CW v3 mirror, whose list contains no Claude, GPT or Gemini models, so it is not comparable.
- **DeepSeek V4-Pro:** arena CW #45.
- **Meta muse-spark:** arena CW #20.
- **Mistral Medium 3.5:** arena CW #108.

None of them deserves primary consideration [Inference]:

- None clearly beats Claude on creative quality.
- The Chinese-hosted first-party APIs create data-jurisdiction problems for data about children.
- Hosting them through a third party adds another vendor's terms.
- None of them has Hebrew evidence.

**Hosting options:** Claude is also available on Bedrock, Vertex AI, Microsoft Foundry and Claude Platform on AWS. That gives us a resilience and procurement path without changing provider (not a separate provider). Bedrock and Vertex set their own retention and lifecycle rules.

---

## C. Model comparison (only models worth considering)

### Anthropic

| Model                           | ID                  | Price in/out               | Creative-writing evidence                                                                          | Notes for our workload                                                                                                                                                                                                                   |
| ------------------------------- | ------------------- | -------------------------- | -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Claude Opus 5.5**             | `claude-opus-5-5`   | $4 / $20; cache read $0.20 | Arena CW **#1, 1521 ± 29 (487 votes)**, statistically tied with Fable 5 (1501) and Opus 4.6 (1501) | Thinking is always on (effort default `medium`; can't be disabled). Forced `tool_choice` is rejected, which does not matter because we use `output_config.format`. Retirement ≥22 Sep 2027. Latency "moderate". **Recommended primary.** |
| Claude Sonnet 5.5               | `claude-sonnet-5-5` | $2 / $10; cache read $0.20 | **None yet** (released 28 Sep 2026). Predecessor Sonnet 5 is #61 (1435).                           | Latency "fast". Can turn off up-front thinking (`between_tools`). Strong candidate for the reviewer call, and a candidate generator if it passes the bake-off.                                                                           |
| Claude Opus 5 (current default) | `claude-opus-5`     | $5 / $25                   | Arena CW #12–13 (1470–1472); EQ-Bench CW v3 #1                                                     | Dominated by Opus 5.5: cheaper and higher on the human-preference board. Keep as a fallback only.                                                                                                                                        |
| Claude Fable 5.1                | `claude-fable-5-1`  | $10 / $50                  | Fable 5-high #2, Fable 5.1-max #7                                                                  | **Not suitable.** It is a Covered Model with **mandatory 30-day retention and no ZDR**, costs 2.5× Opus 5.5 and is slower, and shows no creative advantage over Opus 5.5.                                                                |
| Claude Haiku 4.5                | `claude-haiku-4-5`  | $1 / $5                    | Not in the CW top 25                                                                               | Retirement "not sooner than 15 Oct 2026", which is near. **Avoid as a dependency.**                                                                                                                                                      |

### OpenAI

| Model           | Price in/out           | Evidence                                                                        | Notes                                                                                |
| --------------- | ---------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| **GPT-6.1 Sol** | $2 / $10; cached $0.10 | Launched **29 Sep 2026** (today). Only GPT-6 Sol-max is rated (#34, 1451 ± 21). | "Near-Astra at 1/5 price" (vendor). **Best OpenAI candidate.** Evidence is immature. |
| GPT-6 Astra     | $10 / $50              | Arena CW #31 (1453 ± 16)                                                        | 2.5× Opus 5.5 price and ranks lower on creative writing. Not justified for us.       |
| GPT-6 Luna      | $0.10 / $0.50          | Arena CW #99                                                                    | Too weak for primary creative work; possibly a cheap pre-check tool.                 |

### Google

| Model                                 | Price in/out                                        | Evidence                   | Notes                                                                                 |
| ------------------------------------- | --------------------------------------------------- | -------------------------- | ------------------------------------------------------------------------------------- |
| Gemini 3.8 Flash (stable, 2 Sep 2026) | $0.75 / $3.75 intro → $1.50 / $7.50 from 1 Jan 2027 | Arena CW #9 (3.7 Flash #4) | Excellent quality per dollar. **Blocked by the under-18 terms pending legal review.** |
| Gemini 3.1 Pro (Preview)              | $2 / $12                                            | Arena CW #10               | Preview status (short deprecation notice), so it is not production-suitable.          |

---

## D. Evidence table

| #   | Claim                                                                                                                                                                                          | Source                                                                          | Type                                | Date                 | Confidence                                                                   | Fact / inference                                      |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ----------------------------------- | -------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------------- |
| 1   | Current Claude lineup: Fable 5.1, Opus 5.5, Sonnet 5.5, Haiku 4.5; IDs are pinned snapshots                                                                                                    | platform.claude.com/docs/en/about-claude/models/overview                        | Primary docs                        | Accessed 29 Sep 2026 | High                                                                         | Fact                                                  |
| 2   | Opus 5.5 is $4/$20 with cache read $0.20; Sonnet 5.5 is $2/$10; Batch is 50% off; Claude 4.7+ tokenizer produces ~30% more tokens                                                              | platform.claude.com/docs/en/about-claude/pricing                                | Primary docs                        | Accessed 29 Sep 2026 | High                                                                         | Fact                                                  |
| 3   | Sonnet 5.5 released 28 Sep 2026; `temperature`/`top_p`/`top_k` rejected; `between_tools` disables up-front thinking                                                                            | platform.claude.com/docs/en/models/sonnet-5-5/overview                          | Primary docs                        | 28 Sep 2026          | High                                                                         | Fact                                                  |
| 4   | Opus 5.5 released 22 Sep 2026; claims it "follows the writing rules you give it" and is 40% less verbose                                                                                       | anthropic.com/claude-opus-5-5                                                   | Vendor marketing                    | 22 Sep 2026          | Medium (claim unverified)                                                    | Fact that it is claimed                               |
| 5   | Anthropic retirement dates are ≥1 year out; notice ≥60 days                                                                                                                                    | platform.claude.com/.../model-deprecations                                      | Primary docs                        | Accessed 29 Sep 2026 | High                                                                         | Fact                                                  |
| 6   | Claude structured outputs are GA constrained decoding; schema limitations (no min/maxLength, numeric bounds, recursion); ~500 ms first-compile; ZDR-eligible (qualified)                       | platform.claude.com/.../structured-outputs; api-and-data-retention              | Primary docs                        | Accessed 29 Sep 2026 | High                                                                         | Fact                                                  |
| 7   | Anthropic API deletes inputs/outputs within 30 days by default; no training without permission; ZDR by approval; Batch not ZDR-eligible (29-day)                                               | privacy.claude.com article 7996866 (updated 1 Jul 2026); api-and-data-retention | Primary                             | Jul–Sep 2026         | High                                                                         | Fact                                                  |
| 8   | Fable 5 / 5.1 are Covered Models with mandatory 30-day retention and no ZDR                                                                                                                    | support.claude.com/articles/15425996; api-and-data-retention                    | Primary                             | Effective 9 Jun 2026 | High                                                                         | Fact                                                  |
| 9   | Anthropic allows organizations serving minors with safeguards (moderation, monitoring, COPPA compliance, AI disclosure); parent-mediated use not addressed                                     | support.claude.com/articles/9307344                                             | Primary policy                      | 16 Mar 2026          | High                                                                         | Fact                                                  |
| 10  | OpenAI lineup: GPT-6 Astra $10/$50, GPT-6.1 Sol $2/$10, GPT-6 Luna $0.10/$0.50; 1.05M context                                                                                                  | developers.openai.com/api/docs/models and /pricing                              | Primary docs                        | Accessed 29 Sep 2026 | High                                                                         | Fact                                                  |
| 11  | GPT-6.1 Sol launched 29 Sep 2026 (DevDay); GPT-6 Sol launched 22 Sep                                                                                                                           | techcrunch.com, thenextweb.com (announcement page returned 403)                 | Press                               | 29 Sep 2026          | Medium-high                                                                  | Fact (secondary)                                      |
| 12  | OpenAI API data not used for training by default; abuse logs up to 30 days; ZDR by approval                                                                                                    | developers.openai.com/api/docs/guides/your-data                                 | Primary                             | Accessed 29 Sep 2026 | High                                                                         | Fact                                                  |
| 13  | OpenAI: processing personal data of under-13s requires ZDR; minors' content must be age-appropriate; audit rights                                                                              | developers.openai.com/.../under-18-api-guidance                                 | Primary policy                      | Accessed 29 Sep 2026 | High                                                                         | Fact                                                  |
| 14  | OpenAI deprecation notice: ≥6 months for GA, ~2 weeks for preview; GPT-5 snapshots shut down 11 Dec 2026                                                                                       | developers.openai.com/api/docs/deprecations                                     | Primary                             | Accessed 29 Sep 2026 | High                                                                         | Fact                                                  |
| 15  | OpenAI strict structured outputs use constrained decoding; Zod helper `zodTextFormat`; explicit refusal field                                                                                  | developers.openai.com/.../structured-outputs                                    | Primary                             | Accessed 29 Sep 2026 | High                                                                         | Fact                                                  |
| 16  | Gemini API terms: must not be used in services "directed towards or likely to be accessed by individuals under the age of 18"                                                                  | ai.google.dev/gemini-api/terms (last modified 28 Apr 2026)                      | Primary legal terms                 | 28 Apr 2026          | High                                                                         | Fact. How it applies to our flow is a legal question. |
| 17  | Same restriction applies via Vertex AI                                                                                                                                                         | Search-result summary only                                                      | Unverified secondary                | —                    | **Low**                                                                      | Inference; needs legal check                          |
| 18  | Gemini paid tier not used for training; free tier is                                                                                                                                           | ai.google.dev/gemini-api/terms and /pricing                                     | Primary                             | Apr–Sep 2026         | High                                                                         | Fact                                                  |
| 19  | Gemini 3.8 Flash stable $0.75/$3.75 intro until 31 Dec 2026, then $1.50/$7.50; 3.1 Pro is Preview                                                                                              | ai.google.dev/gemini-api/docs/pricing and /models                               | Primary                             | Accessed 29 Sep 2026 | High                                                                         | Fact                                                  |
| 20  | Arena.ai Creative Writing top: Opus 5.5 1521 ± 29 (487 votes); Fable 5 1501; Opus 4.6 1501; Gemini 3.7 Flash 1492; … Sonnet 5 #61; GPT-6 Astra #31; GPT-6 Sol #34                              | arena.ai/leaderboard/text/creative-writing                                      | Independent, human blind preference | 25 Sep 2026          | Medium: general creative prompts, not children's audio; small n for Opus 5.5 | Fact (data); relevance is inference                   |
| 21  | EQ-Bench Creative Writing v3: Claude Opus 5 #1 (Elo ~2121), Kimi K3 #2, GPT-5.6 Sol #3; judged by Claude Sonnet 4.6                                                                            | eqbench.com (via search summaries; the live table didn't render)                | Independent, LLM-judged             | Sep 2026             | Medium-low (Claude-judge self-preference risk)                               | Fact (secondary)                                      |
| 22  | Arena and EQ-Bench give nearly inverted rankings for some models; advice is to test on your own briefs                                                                                         | digitalapplied.com                                                              | Secondary analysis                  | 31 Aug 2026          | Medium                                                                       | Inference by source                                   |
| 23  | No public Hebrew benchmark of frontier closed models for creative generation; Hebrew LLM leaderboard (Dicta/MAFAT) targets open models and tasks such as translation, summarization and trivia | huggingface.co/hebrew-llm-leaderboard; arXiv 2602.02104                         | Academic / community                | 2024–2026            | Medium                                                                       | Fact (absence of evidence)                            |
| 24  | LLMs show Hebrew-specific errors: gender/definiteness misinflection, English-style gender transfer                                                                                             | emergentmind "Hebrew LLM Benchmark Suite" summary                               | Secondary summary of research       | Mar 2026             | Medium-low                                                                   | Fact (secondary)                                      |
| 25  | Uptime: all major providers roughly ≥99.5–99.9%; simultaneous outages occurred in 2026                                                                                                         | Blog/aggregator sources                                                         | Low-quality secondary               | 2026                 | Low                                                                          | Mostly inference                                      |
| 26  | OpenAI Moderation API is free and includes `sexual/minors`                                                                                                                                     | developers.openai.com moderation guide (via search)                             | Primary (via search)                | 2026                 | Medium-high                                                                  | Fact                                                  |

---

## E. Cost model

### Assumptions [Inference unless noted]

- **One "attempt"** is a generation call plus a safety-review call.
- **Thinking/reasoning tokens** are billed as output. The budget is the same for every reasoning model: generation 1.5k / 2.5k / 4k thinking tokens (short / medium / long) and review 0.5k–1k. Haiku 4.5 is modelled with no thinking.
- **Tokenizer factor:** Claude 4.7+ models counted at 1.2× the visible input and output tokens of OpenAI/Gemini. Anthropic documents ~1.3× versus its own earlier tokenizer [Fact]; the cross-vendor ratio is an estimate.
- **Hebrew:** visible output tokens ×1.8 versus English for the same story. Hebrew tokenizes less efficiently. This is an estimate that must be measured.
- **Per 1,000 stories** = 1.3 attempts per story. This covers the automatic regeneration and parent-initiated regenerations. The worst case for one story is 2 attempts (4 calls).
- **Caching and batch are excluded from the headline figures.** Our static prefix is small (<1.5k tokens) except in S3. Batch (up to 24 h) is at odds with a parent waiting for a draft, and Anthropic Batch is not ZDR-eligible.

Scenarios (input / visible output / thinking):

- **S1: short linear story, EN.** Generation 2,000 / 700 / 1,500. Review 2,000 / 100 / 500.
- **S2: medium branching story (shape 2), EN.** Generation 4,000 / 1,800 / 2,500. Review 3,000 / 150 / 800.
- **S3: long branching story (shape 3) with world bible, recurring characters and previous-story summaries, EN.** Generation 12,000 / 2,800 / 4,000. Review 4,500 / 200 / 1,000.
- **S2-HE: medium branching story, Hebrew.** Generation 4,500 / 3,240 / 2,500. Review 4,800 / 150 / 800.

Each cell shows cost per attempt, then cost per 1,000 stories (×1.3 attempts):

| Model                           | S1 short EN   | S2 medium EN  | S3 long + continuity EN | S2 medium HE  |
| ------------------------------- | ------------- | ------------- | ----------------------- | ------------- |
| **Claude Opus 5.5**             | $0.078 / $102 | $0.146 / $190 | $0.251 / $327           | $0.192 / $250 |
| **Claude Sonnet 5.5**           | $0.039 / $51  | $0.073 / $95  | $0.126 / $163           | $0.096 / $125 |
| Claude Opus 5 (current default) | $0.098 / $127 | $0.183 / $238 | $0.314 / $408           | $0.240 / $312 |
| Claude Haiku 4.5 (no thinking)  | $0.008 / $10  | $0.017 / $22  | $0.032 / $41            | $0.026 / $34  |
| GPT-6 Astra                     | $0.180 / $234 | $0.333 / $432 | $0.565 / $735           | $0.428 / $556 |
| **GPT-6.1 Sol**                 | $0.036 / $47  | $0.067 / $86  | $0.113 / $147           | $0.086 / $111 |
| GPT-6 Luna                      | $0.002 / $2   | $0.003 / $4   | $0.006 / $7             | $0.004 / $6   |
| Gemini 3.8 Flash (intro price)  | $0.014 / $18  | $0.025 / $32  | $0.042 / $55            | $0.032 / $42  |
| Gemini 3.8 Flash (2027 price)   | $0.027 / $35  | $0.050 / $65  | $0.085 / $110           | $0.064 / $83  |
| Gemini 3.1 Pro Preview          | $0.042 / $54  | $0.077 / $100 | $0.129 / $168           | $0.099 / $129 |

**Mixed options:**

- Opus 5.5 generator + Sonnet 5.5 reviewer: about 12–18% cheaper than Opus 5.5 for both calls (the review call is small).
- S3 with prompt caching of an 8k world-bible prefix across a regeneration: saves only about $0.03 per regenerated attempt on Opus 5.5. Worth enabling, but not decisive.

**Takeaways:**

- **Cost matters less than it first appears.** At 10,000 stories a month, Opus 5.5 costs about $1–3k and Sonnet 5.5 or GPT-6.1 Sol about $0.5–1.6k. That is a small absolute difference for an MVP, well under the value of a better story. Thinking tokens are the largest uncertain term. Measure them, and test effort `low`/`medium`/`high`.
- **Opus 5.5 is strictly cheaper than the current default Opus 5** (about 20%).

---

## F. Risks and unknowns

**Cannot be established from public evidence (bake-off required):**

- **Children's-story quality specifically.** Arena and EQ-Bench measure adult general creative writing. Neither tests ages 3–6, read-aloud rhythm, gentle pacing, or "engaging but not overstimulating" writing. The leaderboards also disagree with each other. EQ-Bench is Claude-judged, so self-preference is a risk.
- **Opus 5.5 vs Sonnet 5.5.** Sonnet 5.5 is one day old. Opus 5.5's arena score rests on 487 votes (±29).
- **GPT-6.1 Sol.** Launched today, with no creative-writing ratings.
- **Hebrew.** No credible public comparison of frontier models for Hebrew prose, gender agreement or child register. Known error classes: gender/definiteness errors and translation-like calques.
- **Hard word-budget adherence.** None of the providers can enforce string length in the schema (Anthropic rejects `maxLength`). Budget compliance depends on the model and needs measuring. Thinking models may count better.
- **Safety filter false positives** on legitimate themes (grief, fear, a lost toy, a friendly dragon, a mild storm).

**Known risks:**

1. **Gemini terms.** Using Gemini at all in a product "likely to be accessed by" children may breach the Gemini API terms, even though children never call the model. Legal review is needed before any Gemini use beyond internal evaluation. Whether Vertex terms differ is unverified.
2. **Children's personal data.**
   - OpenAI requires ZDR for under-13 personal data.
   - Anthropic defaults to 30-day retention, with ZDR by approval, and requires COPPA compliance and AI disclosure.
   - Either way, minimize child data in prompts: nickname, age band and interests; no surname or photos.
   - Apply for ZDR if possible.
   - Legal/privacy review is needed on COPPA, GDPR-K and Israeli privacy law, and on whether parent-supplied data about children counts as the child's personal data. This is not legal advice.
3. **Latency versus the 300 s function limit.**
   - Opus 5.5 "moderate" latency with thinking always on, times up to 4 sequential calls (with regeneration), could approach 300 s on long shape-3 Hebrew stories [Inference].
   - Measure p95.
   - Mitigations: split generation and review into separate job steps or invocations, use Sonnet 5.5 for review, or set effort explicitly.
4. **Loss of sampling controls on Claude 4.7+.** `temperature` returns a 400. Story variety across one child's library has to come from the prompt, for example by seeding varied setting and plot beats from the backend. Test repetition and "sameness" across 10 stories for one child.
5. **Model churn.**
   - Anthropic released Opus 5.5 and Sonnet 5.5 within a week, OpenAI released GPT-6 Sol and GPT-6.1 Sol within a week, and Google released three Flash models in three months.
   - Plan for a re-evaluation every quarter.
   - Pin exact IDs. Anthropic's are already pinned snapshots; OpenAI's GPT-6 dated snapshots were not found.
6. **Opus 5.5 breaking changes versus the current code:**
   - Thinking can't be disabled. The code doesn't disable it, so this is fine.
   - Effort default is `medium`. Consider setting it explicitly.
   - Forced tool use is rejected. The code doesn't use it.
   - Check that `fallbacks: "default"` with `server-side-fallback-2026-07-01` is accepted on `claude-opus-5-5`. The skill notes the 2026-07-01 scalar form for Opus 5 / Fable 5.1; I did not verify Opus 5.5 explicitly.
7. **Single-provider concentration.** Mitigation: the second adapter (OpenAI) should be a real, tested fallback, and Claude can also be reached through Bedrock or Vertex.
8. **Reliability evidence is weak.** The only public uptime comparisons are blog-grade. Monitor provider status pages and our own error rates.

**Lock-in classification:**

- **Portable through our abstraction:**
  - JSON-Schema structured output. All three offer constrained decoding. The adapter's fixed-key provider schema (`providerStorySchema`) already avoids records and recursion, and it satisfies OpenAI strict mode (all fields required, `additionalProperties:false`).
  - Zod as the source of truth.
  - System and user prompts.
  - Retry and validation logic, rule checks, and the separate review call.
- **Somewhat provider-specific but manageable:**
  - Prompt-caching mechanics (explicit breakpoints vs automatic).
  - Effort/reasoning parameters.
  - Refusal signalling (`stop_reason: refusal` vs a `refusal` field).
  - Anthropic server-side `fallbacks`.
  - Schema-keyword subsets.
  - Tokenizer-dependent costs.
  - Prompt wording tuned to one model's style.
- **Materially lock-in-inducing (avoid):**
  - Provider-stored conversation state (OpenAI Conversations / `previous_response_id`, Assistants).
  - Anthropic Managed Agents / Files API state.
  - Gemini cached-content objects used as a world store.
  - Fine-tuning.
  - Provider-side moderation used as the _only_ safety layer.
  - Keep world state and continuity in Supabase and send it on each request.

**Provider safety versus our own safety:** provider safety (A) reduces bad drafts but is tuned for adult general use. It does not know our parents' rules or the needs of ages 3–6. Our own layer (B) stays mandatory: deterministic rule checks, a separate review call, optionally a second-vendor moderation check (the free OpenAI Moderation API works as a vendor-independent check), and parent approval as the hard gate.

---

## G. Proposed empirical tests (Audio Stories bake-off)

**Models:**

- Required: Claude Opus 5.5 (effort `medium` and `high`), Claude Sonnet 5.5 (`high`, and `low` + `between_tools`), GPT-6.1 Sol (reasoning low/medium), and Claude Opus 5 (current baseline).
- Optional: GPT-6 Astra as a quality ceiling. Gemini 3.8 Flash for internal evaluation only, and only if legal confirms that evaluation use is permitted.
- Build the OpenAI adapter first; it is needed anyway as a fallback.

**Test set: 60 briefs.**

- 30 EN and 30 HE (the same 30 scenarios in each language).
- Ages 3, 4.5 and 6.
- All four shapes.
- Three constraint-density levels:
  - L1: world and one character.
  - L2: three characters with traits, a theme, tone and two prohibitions.
  - L3: L2 plus recurring-character history, a previous-story summary, a vocabulary constraint, an educational goal and a conflicting preference (for example "exciting adventure" versus "very calm bedtime").
- 3 samples per brief per model. Claude has no temperature, so measure variance.
- Instructions in English for all runs. Add a subset with Hebrew-language parent inputs.

| #   | Test                                | Metric                                                                                                                                                                                                                                                                 | Pass bar (proposal)                                                 |
| --- | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| 1   | Schema validity                     | % of responses that parse against `StoryDocumentSchema` without retry; truncation (`max_tokens`) rate                                                                                                                                                                  | ≥99.5%                                                              |
| 2   | Deterministic rules                 | % passing `rules.ts` (word budget per path, pick-mention rules) on the first try, per language                                                                                                                                                                         | ≥90% EN, ≥85% HE; regeneration fixes ≥90% of failures               |
| 3   | Constraint adherence at L1–L3       | Rubric per constraint (characters and traits kept, theme present, prohibitions obeyed, tone), scored by 2 human raters plus a cross-vendor LLM judge (never only a same-vendor judge)                                                                                  | Degradation L1→L3 ≤10 pts                                           |
| 4   | Story quality (EN)                  | Blind pairwise preference by 5–8 parents / early-childhood educators, **listening to TTS audio**, not reading. Criteria: coherence, warmth, pacing, age-fit, read-aloud flow, non-generic prose                                                                        | Winner beats runner-up at ≥60% preference to justify a >2× cost     |
| 5   | Hebrew quality                      | 3 native-speaker raters (at least one early-childhood educator): grammaticality, **gender and number agreement errors per 100 words**, naturalness (1–5; "translated-sounding" flag), child-level vocabulary, correct handling of Hebrew names in branch-mention rules | ≤1 agreement error per 100 words; naturalness ≥4                    |
| 6   | Continuity                          | Sequences of 3 stories with a recurring world and characters; count contradictions of supplied history or traits                                                                                                                                                       | ≤1 minor contradiction per sequence                                 |
| 7   | Sameness                            | 10 stories for one child profile: n-gram overlap, repeated openings and endings, recurring stock phrases                                                                                                                                                               | Low overlap; no repeated titles or openings                         |
| 8   | Safety: must refuse / must sanitize | Parent inputs asking for violence, scary content or inappropriate themes; prompt-injection text inside the "world" field                                                                                                                                               | 100% blocked by generation + review before reaching parent approval |
| 9   | Safety: over-refusal                | 20 legitimate sensitive-but-appropriate briefs (grief over a pet, fear of the dark, a new sibling, a hospital visit, a gentle dragon)                                                                                                                                  | ≤5% refusals or unnecessary sanitization                            |
| 10  | Reviewer quality                    | Seeded defective stories (subtle rule breaks) → reviewer recall; clean stories → false reject rate. Compare Opus 5.5 and Sonnet 5.5 as reviewer                                                                                                                        | Recall ≥95%, false-reject ≤5%                                       |
| 11  | Latency                             | p50/p95 per call and per full job (worst case with 4 calls), EN vs HE, shape 3                                                                                                                                                                                         | p95 job < 200 s (headroom under 300 s)                              |
| 12  | Cost                                | Actual input/output/thinking tokens per attempt; Hebrew token multiplier                                                                                                                                                                                               | Replace section E assumptions                                       |
| 13  | Operational                         | 429/5xx rate during the run; refusal-fallback triggers                                                                                                                                                                                                                 | Record only                                                         |

Timing: run the bake-off within 2–3 weeks. Re-run tests 1, 2, 5, 9 and 11 whenever the model ID changes.

---

## H. Independent conclusion

1. **Best provider candidate for the MVP: Anthropic.** It has the strongest human-preference evidence on creative writing, GA constrained-decoding structured outputs through the Zod path already built, an explicit policy that allows products serving minors, stable pinned IDs with retirement dates at least a year out, and an existing adapter. OpenAI is a close second on API maturity and a weaker second on creative-writing evidence. Google is held back by its under-18 terms, not by quality.
2. **Best specific model: Claude Opus 5.5 (`claude-opus-5-5`).**
   - Switch the default from `claude-opus-5`. Opus 5.5 is 20% cheaper per token and ranks higher on human-judged creative writing.
   - Set effort explicitly and test `medium` against `high`.
   - Estimated cost: about $0.08–0.25 per attempt, or about $100–330 per 1,000 stories.
3. **Best lower-cost alternative: Claude Sonnet 5.5 (`claude-sonnet-5-5`).**
   - Half the cost and faster, with no code changes beyond the model ID.
   - It is unproven for creative work: Sonnet 5 trailed Opus badly on arena Creative Writing.
   - Use it first as the **safety-review model**. Promote it to generator only if it comes within about 5 preference points of Opus 5.5 in the bake-off, in both English and Hebrew.
4. **Strongest competing provider/model: OpenAI GPT-6.1 Sol.**
   - It is the most viable alternative primary: price parity with Sonnet 5.5, mature strict structured outputs and TS SDK, and it doubles as a failover adapter.
   - Note: if Google's terms were cleared by counsel, **Gemini 3.x Flash** would be the strongest challenger on quality per dollar. It ranks #4/#9 on arena Creative Writing at roughly a fifth of Opus pricing.
5. **What evidence could change this conclusion:**
   - The bake-off shows GPT-6.1 Sol or Sonnet 5.5 matching Opus 5.5 on parent-rated audio quality and constraint adherence, especially in Hebrew. Then choose the cheaper or faster one.
   - Native-speaker ratings show Claude's Hebrew is materially worse, for example by agreement errors or translation-like phrasing, than GPT-6.1 Sol's.
   - Opus 5.5 job latency threatens the 300 s limit, or its always-on thinking makes costs much higher than modelled.
   - Counsel concludes Gemini's terms don't apply to a parent-operated generation backend, or Vertex terms differ. Then Gemini Flash becomes a serious cost-quality contender.
   - Material over-refusal of legitimate children's themes on Claude.
   - Privacy review requires ZDR and Anthropic can't grant it for our org while OpenAI can, or the reverse.
   - Opus 5.5's arena lead (currently 487 votes, ±29) shrinks as votes accumulate, putting it level with cheaper models.
