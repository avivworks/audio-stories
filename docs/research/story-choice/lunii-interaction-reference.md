# Lunii interaction reference for Foundation

Research date: 2026-09-24. Scope: official public documentation of Lunii's existing interaction patterns, to inform D1/D2 without inventing a new flow. This is a bounded desk review, not hands-on testing or a completed research package. It does not change approved product scope or acceptance criteria.

## Verified patterns

| Finding                                                                                                                                                                                                              | Primary source                                                                                                                    | Application and limit                                                                                                                                              |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Lunii distinguishes choices before playback from choices during the narrative.                                                                                                                                       | [Official catalogue categories](https://lunii.com/fr-ca/thematiques)                                                              | Mes Histoires à Composer uses preliminary choices; Participe à l’Aventure uses in-story choices. The latter matches the already requested interaction.             |
| My Fabulous Storyteller uses a selection wheel to browse options, OK to confirm, and Home to return.                                                                                                                 | [Official operating instructions](https://support.lunii.com/hc/en-gb/articles/360002274097-How-does-My-Fabulous-Storyteller-work) | Reuse the logical separation of navigation and confirmation; the software trial is parent-operated. Physical controls do not establish toddler computer usability. |
| La Louve de Rome is a currently listed in-story-choice title for Ma Fabrique and FLAM, marked age 5+. Its description presents a choice between following a lead toward Circus Maximus and heading toward the Forum. | [Official title page](https://lunii.com/fr-eu/products/la-louve-de-rome)                                                          | Concrete evidence of an existing choice during a story. This example does not establish that every choice has two options or that paths later reconnect.           |

## What this does not establish

- No complete branch graph, universal number of options, reconnection rule or number of endings was established from the inspected sources.
- No title was played end-to-end. Availability of a marketed pattern is evidence that it exists, not independent proof of engagement or suitability across ages 1–5.
- The cited catalogue addresses ages 3–8 and the concrete title is 5+. Do not infer suitability for the whole MVP age range from those labels.
- No supported Lunii integration API or reusable runtime was established in this review. Do not claim an SDK exists or choose custom development before a targeted reuse/integration check.

## Reuse and evidence follow-up

Emulate the documented interaction pattern: hear a story, encounter a bounded choice, browse available alternatives, confirm and continue. Adapt the controls for a parent operating the software test. Do not adopt a branch graph without evidence or owner approval.

Before proposing the detailed story graph, inspect a complete relevant interactive title through an authorized demo, documented walkthrough or available playback access. Capture option counts, selection/confirmation behavior, continuation differences, any reconnection and ending behavior. If the full graph remains inaccessible, record that limitation and present design alternatives as proposals rather than facts about Lunii. No purchase is authorized by this research note.

Separately check reusable audio playback and structured-story tools before selecting implementation components. This note is product-pattern evidence, not a recommendation to integrate Lunii or build a custom runtime.

## Candidate test cases for later approval

These are research-derived candidates, not newly approved acceptance criteria:

- Browsing alternatives and confirming a selection are distinguishable actions; the confirmed selection leads to the corresponding prepared continuation.
- Replay with a different selection reaches the content associated with that selection.
- Back navigation at a choice has a specified outcome rather than silently selecting an option.

For the current software trial, the parent operates the controls. Do not record the need for that assistance as a failure or use it to predict independence on future physical hardware.
