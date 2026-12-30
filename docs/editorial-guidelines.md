# Editorial guidelines

Preserve what the pupil received and identify exactly what the organizer supplied for assessment. A teacher should be able to inspect both pages and understand any remaining uncertainty.

## Worked example

In [Аз съм българче, grade 3, 7 March 2026](https://smb-pleven.com/wp-content/uploads/2026/03/Tema_3klas_2026_Az_sam_balgarche.pdf#page=1), a story adapted from Катя Антонова contains an underlined word. [Question 3](https://smb-pleven.com/wp-content/uploads/2026/03/Tema_3klas_2026_Az_sam_balgarche.pdf#page=2) asks which replacement keeps the sentence’s meaning. The [key on page 5](https://smb-pleven.com/wp-content/uploads/2026/03/Tema_3klas_2026_Az_sam_balgarche.pdf#page=5) awards two points for Б.

- Locate `ASB-2026-MAIN-3` in the [ASB register](../sources/papers/ASB.json) and open the [2026 edition](../compiled/ASB/2026.json). Position `"3"` references `ASB-2026-3-03` in `compiled/ASB/2026.json`.
- Keep the story, its credit and an image of the underlining together in `ASB-2026-MAIN-3-asb-story`. Reference that ID from the problem’s `materialIds`. Preserve the three Cyrillic choice labels in order. Classify the skills as `reading` and `vocabulary` and the response as `choice`.
- Cite page 2 for the question and page 5 for the key. Both citations use the same original document ID. Record the following object under the appearance’s `assessment`.

```json
{
  "basis": "official-key",
  "mode": "direct",
  "answer": "Б",
  "correctChoice": "Б",
  "maxPoints": 2
}
```

Question 25 on [page 4](https://smb-pleven.com/wp-content/uploads/2026/03/Tema_3klas_2026_Az_sam_balgarche.pdf#page=4) asks the pupil to create a story. Keep both pictures, the questions and the supporting words. The [nine criteria on page 7](https://smb-pleven.com/wp-content/uploads/2026/03/Tema_3klas_2026_Az_sam_balgarche.pdf#page=7) carry 24 points in total. Record `official-criteria` with `human-assessment`. A single model story could mislead readers about the range of acceptable work.

## Transcribe the paper

1. Confirm the publisher, date, round, variant, grade boundaries and printed numbering. A combined file may restart numbering for each grade. Keep layouts, choices and subparts with the appropriate number.
2. Compare the transcription visually to the page. Preserve deliberate errors, dialect, punctuation, accents, capital letters, speakers, stanza breaks, visible blanks and the order of options. Check Cyrillic characters that resemble Latin ones. Keep a crop when the placement of a word, underline or colour carries meaning.
3. Preserve credits on stories, poems and illustrations. Record common directions and texts once per edition. Include word limits, viewpoint, reading or listening instructions and anything else that changes what a pupil must do.
4. Keep marked answers on the assessment side. Use the unmarked image on the problem. A missing passage, image or part of the prompt is a research gap. Never reconstruct a prompt from an answer key.
5. Search for the complete task in earlier editions before assigning an ID. A repeated title or passage alone does not establish a repeated problem. See the [data model](data-model.md#edition-and-appearance).

## Record grading evidence

Use the latest documented correction for the exact paper. Keep its source alongside the original. Choose the assessment basis from the evidence and the assessment mode from the judgment required.

| Basis | Evidence to keep | How to assess |
| --- | --- | --- |
| `official-key` | Cite `key` for the accepted answer, ordered parts or alternatives. Preserve the spelling and printed choice label. | `direct` for an unambiguous check. Use `human-assessment` for interpretation, layout-sensitive answers or conflicting evidence. |
| `official-example` | Cite `example` and preserve the organizer’s example and its qualifications. | A human decides whether another wording meets the request. |
| `official-criteria` | Cite `criteria` and preserve each condition and any published weights or deductions. | Use human assessment for writing and judgment. Use direct checks only for fully specified objective rules. |
| `best-effort` | After a documented unsuccessful search for the key, supply an explicitly independent answer, `missingEvidence` and the public `checkedUrls`. | Apply only to complete questions. Keep this status visible and revisit it when official evidence appears. |
| `unavailable` | Explain the gap in `note`. A row identifying only a writing task may be cited as `guidance`. Leave the answer and rubric absent. | Human assessment only. Keep the search for guidance open. |

Use `criteria` citations whenever adding a criteria list, including alongside an example. In `assessment.explanation`, distinguish a published `official-solution` with a `solution` citation from a contributor’s `best-effort` explanation. An independent explanation leaves the official answer unchanged.

For multiple accepted answers, keep `alternatives` and any required number in `requiredCount`. For labeled subparts use `components`. Record explicit `maxPoints`, partial weights and `deductionPerError` exactly, including fractions. Omit unknown maxima. A calculated subtotal belongs in a note. For example, the ASB grade 3 open reading section leaves its subtotal blank. The six weights sum to 30.

## Handle discrepancies

Follow the [print review](printing.md) for all appearances, including complete overrides. Keep the public Bulgarian explanation in `assessment.print.note` separate from internal notes. Check every approved image against its exact use. An image-only key needs its own printable diagram.

Keep the printed question and key, describe the difference in `assessment.conflict`, select `human-assessment` and seek an official clarification. A conflict with an established key is insufficient grounds for replacing it with a personal answer. Where even the matching paper or numbering is uncertain, keep the position in research.

For Любословие 2026, [grade 2 tasks 13 and 15](https://12eb4234-485a-f966-005b-9883c552e5bf.filesusr.com/ugd/817b84_57e01977901d4814b4c2a358ad4449b7.pdf#page=7) illustrate two different discrepancies. The [key](https://12eb4234-485a-f966-005b-9883c552e5bf.filesusr.com/ugd/817b84_ce59fa314a304401910dc81e9271de99.pdf#page=2) lists 14 words where the first prompt asks for 12. It gives a singular form for a plural word in the second. Preserve both records and the dependency from 16 to 15. The [competition brief](../research/competitions/LYUB.md) also describes the grade 11 author and title discrepancy.

When a correction arrives, record the old decision, reason, new evidence and all affected appearances. Check dependent questions and repeats. Follow [maintenance](maintenance.md) to submit the exact changes for approval.
