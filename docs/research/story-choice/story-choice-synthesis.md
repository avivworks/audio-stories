# Story choice research synthesis

Date: 2026-09-24. Status: public-source research pass completed; full research Definition of Done not met. Product behavior remains open for owner decision after evidence gaps are addressed.

Update: the [targeted follow-up](story-choice-followup.md) adds direct author evidence of three finite paths in Flora et Colette and clarifies the remaining access gap. Read that update alongside the initial findings below.

Two agents independently investigated Lunii choice effects and adjacent bounded narrative patterns. Their [source notes](story-choice-source-notes.md) preserve assignments and findings. The Foundation lead checked key sources and synthesized the results. These are separate agent investigations, not a claim of different-model validation. No full Lunii story was played, no paid content was purchased, and no tool or dependency was installed.

## Findings and evidence

| Finding                                                                                                                                                                               | Source and inspection method                                                                                                                                                                                                                                                                | Limit                                                                                                                                                                                               |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lunii documents a controlled selection pair: Gaston / castle / ghost / broom, then the same first three selections with a hat. They select successive stories.                        | [Official Night Mode instructions](https://support.lunii.com/hc/fr/articles/4404835664145-Le-mode-Nuit), document inspected 2026-09-24.                                                                                                                                                     | The plot of each recording is not provided. This identifies the pair to compare, but does not prove whether the change is cosmetic or causal.                                                       |
| L’incroyable Narratomatic describes distinct narrative premises, including a planet explorer and a search for a lost goldfish, in the preliminary-choice category.                    | [Official title page](https://lunii.com/fr-eu/products/l-incroyable-narratomatic), inspected by the Lunii researcher 2026-09-24; lead fetch failed with a cache miss.                                                                                                                       | Age 7+. No exact mapping from one changed selection to plot differences. Evidence against treating the category as uniformly one reskinned plot, not a controlled comparison or proof for ages 1–5. |
| La Louve de Rome presents a choice between following a lead toward Circus Maximus and heading toward the Forum. L’Anniversaire volé presents three doors to different holiday worlds. | [Rome title](https://lunii.com/fr-eu/products/la-louve-de-rome) and [birthday title](https://lunii.com/fr-fr/products/l-anniversaire-vole), official descriptions, inspected 2026-09-24.                                                                                                    | Both marked 5+. Only described choices are known; complete continuation and ending graphs are unknown. Catalogue duration is not verified playthrough duration.                                     |
| Ink explicitly supports different local dialogue paths that gather into a common next passage, with later conditions referring to prior choices.                                      | [Official writing manual](https://github.com/inkle/ink/blob/master/Documentation/WritingWithInk.md?plain=1), documented code example inspected by the narrative researcher. [Official tutorial](https://www.inklestudios.com/ink/web-tutorial/) describes use of this structure in 80 Days. | Evidence of a shipped authoring pattern, not of Lunii internals or suitability for toddlers. Documentation inspected on 2026-09-24; repository links are not version-pinned.                        |
| A shared chapter sequence can retain consequences of earlier choices: Choice of the Dragon uses earlier character tendencies to affect later outcomes.                                | [Developer explanation](https://www.choiceofgames.com/2011/07/by-the-numbers-how-to-write-a-long-interactive-novel-that-doesnt-suck/), 2011 article inspected 2026-09-24.                                                                                                                   | An adjacent product pattern. Numeric stats and this title's subject matter are not proposed requirements for Audio Stories.                                                                         |

Agreement across findings: meaningful consequences do not inherently require a full branching tree. Difference: Lunii public descriptions establish choices but not their full structure, whereas the adjacent developer sources explicitly document reconvergence and remembered consequences. These are different evidence scopes, not competing claims about one implementation.

## What is actually mapped

Documented Lunii examples, not playback observations:

| Start                      | Described choice                    | Next destination    | Later choices / ending |
| -------------------------- | ----------------------------------- | ------------------- | ---------------------- |
| Missing-wolf investigation | Follow Tiloup                       | Circus Maximus      | Unknown                |
| Same investigation         | Follow the stranger's advice        | Forum               | Unknown                |
| Forgotten birthday         | Halloween / Christmas / Easter door | Corresponding world | Unknown for all three  |

The ink manual supplies an inspectable adjacent example: a murder answer leads to three suspect choices; a suicide answer leads to two certainty choices; all five sequences gather at a shared subsequent scene. This is a documented partial example, not a complete story or evidence that Lunii uses the same structure.

## Bounded content comparison

This is a calculation for comparing structures, not an estimate of production cost or approved scope. Assume two independent stories, three choices encountered per playthrough, two options at each choice, no loops, one language/voice and one recording per block. Each playthrough has seven one-minute blocks: introduction, first response, bridge/prompt, second response, bridge/prompt, third response, ending. Pauses, preliminary-choice variants, retakes and music are excluded. Two options and seven minutes are illustrative assumptions only.

| Structure                                                                        | Paths per story | Unique blocks per story | Ending assets per story | Total blocks for two stories | Listening per story / total recorded narration |
| -------------------------------------------------------------------------------- | --------------: | ----------------------: | ----------------------: | ---------------------------: | ---------------------------------------------- |
| Local consequences, then reconnect; common ending                                |               8 |                      10 |                       1 |                           20 | 7 minutes / 20 minutes                         |
| Local consequences, then reconnect; remembered choice selects one of two endings |               8 |                      11 |                       2 |                           22 | 7 minutes / 22 minutes                         |
| Fully separate subsequent content at every choice prefix                         |               8 |                      29 |                       8 |                           58 | 7 minutes / 58 minutes                         |

Derivation with `b` options: path count is `b³`; common-ending blocks are `4 + 3b`; a fixed `e` ending variants gives `3 + 3b + e`; a full seven-block tree gives `1 + 2b + 2b² + 2b³`. Across two separate stories the number of selectable complete paths is 16, not 64. Counts distinguish unique recorded content from possible playthrough sequences.

The full-tree row is a burden baseline, not a proposal: with two options it has seven distinct choice nodes in the whole graph, although only three are encountered per playthrough. It is not eligible if three choice points means three authored nodes total. Reconverging state can also become combinatorial if every earlier combination changes every later block. Finite content requires explicit authoring limits; an engine alone does not enforce them.

Preliminary choices can add another multiplier. If every one of `v` preliminary combinations requires a distinct complete recording set, the content count multiplies by `v`. Shared assets may reduce that burden, but their reuse cannot be assumed until actual content differences are known.

## Reuse before custom development

| Candidate                                                                                                                    | Reuse opportunity                                                                                                                                  | Remaining gap                                                                                                                                             |
| ---------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Ink and Inky](https://www.inklestudios.com/ink/)                                                                            | Existing narrative language, preview, export and runtime; official page identifies MIT licensing. Evaluate before inventing an authoring language. | No decision to adopt. Assess fit for a restricted validated story contract and content limits.                                                            |
| [inkjs](https://github.com/y-lohse/inkjs)                                                                                    | Maintained JavaScript port with documented runtime/compiler compatibility; a candidate for web integration.                                        | No integration spike performed. Verify version compatibility and maintenance before choosing it.                                                          |
| [Ink audio tags](https://github.com/inkle/ink/blob/master/Documentation/RunningYourInk.md)                                   | Official runtime guide demonstrates linking audio filenames to narrative content.                                                                  | Parent generation, approval, versioned audio readiness and synchronization still need a product-specific contract. Tags do not implement those workflows. |
| [ChoiceScript testing guidance](https://www.choiceofgames.com/make-your-own-games/testing-choicescript-games-automatically/) | Reuse traversal and coverage-testing patterns.                                                                                                     | Its tooling is not a drop-in test runner for another story format.                                                                                        |

No supported Lunii integration API or reusable runtime was established in this research. That is an evidence gap, not proof none exists. No custom engine is selected by this report.

## Candidate evaluation cases

Proposals for later acceptance review, not new approved criteria:

- Changing one preliminary selection produces the content change its prompt promises; compare objective, events, dialogue, ordering and ending. Basis: the Night Mode selection pair; actual plot effect remains unverified.
- Every reachable path terminates within agreed content and playback limits. Basis: owner finite-content boundary; traversal approach informed by ChoiceScript testing guidance.
- Shared scenes remain coherent after every incoming alternative. Basis: ink gathers example; applies only if this pattern is selected.
- Remembered choices affect only the intended later content and reset for a new playthrough. Basis: Choice of the Dragon delayed consequences; applies only if state is selected.
- Every accessible continuation has approved, ready audio from the correct story version. Basis: existing parent-approval boundary and DEC-004 synchronization rule, adapted to the audio-tag integration opportunity.
- Validate transitions across all paths, not only coverage of individual audio blocks. Basis: ChoiceScript testing guidance and the path-versus-block calculation above.

The parent operates the software test. Assistance is not a failure metric or evidence about independence on a future physical device.

## Decision readiness and next evidence

Ready: explain established finite alternatives and their content-volume tradeoffs; reject the assumption that choices require unbounded growth. Not ready: declare the exact effect of a single preliminary Lunii choice or its full in-story topology. No narrative option is selected here.

The smallest remaining evidence is authorized playback or scripts for Gaston/castle/ghost/broom versus hat, plus full path inspection of one relevant in-story title. The researcher should compare the pair while holding the first three selections constant, then map all reachable alternatives of the interactive title to endings. Public descriptions and chapter lists inspected in this pass do not supply that evidence. A one-path demo cannot establish a complete graph. Purchases and account access are not assumed.

Definition of Done audit: existing examples, adjacent patterns, reusable components, quantitative comparison and candidate tests are supplied. Paired full-content comparison and complete relevant Lunii topology remain unmet. The owner requested a decision after research; retain Q2 as open rather than requesting an unsupported design selection. Independent D4 setup can proceed while that evidence is obtained.

## Review

A separate documentation reviewer checked the synthesis, brief, workflow and template on 2026-09-24 and found no blockers in arithmetic, evidence labeling or scope boundaries. Source notes and candidate-test provenance were added following review. Technical versions still need pinning before an adoption decision. This was documentation review, not product QA or playback verification.
